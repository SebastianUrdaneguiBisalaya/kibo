import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fail, ok, type Result } from '@kibo/core';
import { z } from 'zod';
import type { ComponentId, ComponentProgress, ComponentStatus } from './contract';
import { type DownloadFetch, download } from './download';
import { type Extract, extract as systemExtract } from './extract';
import { COMPONENTS, type ComponentDefinition } from './sources';
import { type FindSystemBinary, findSystemBinary } from './system';

// Written last, inside the component's folder: without it the component does not count as installed.
const MARKER = 'component.json';
const markerSchema = z.object({ binary: z.string(), version: z.string() });

export type ComponentStoreOptions = {
	arch: string;
	definitions?: Record<ComponentId, ComponentDefinition>;
	extract?: Extract;
	fetch: DownloadFetch;
	findSystem?: FindSystemBinary;
	onProgress: (progress: ComponentProgress) => void;
	platform: string;
	/** Folder that holds every component; deleting it removes them all. */
	root: string;
};

export type ComponentStore = {
	/** The program to run: the one already on the system, else the one Kibo downloaded; null when there is none. */
	binaryPath: (id: ComponentId) => Promise<string | null>;
	/** Stops an install in progress; false when there is none. */
	cancel: (id: ComponentId) => boolean;
	/** Removes what an interrupted install left behind; call it when the app starts. */
	cleanUp: () => Promise<void>;
	/** Aborts every install, for when the app quits. */
	dispose: () => void;
	/** Downloads, verifies and unpacks the component. A failed or cancelled install leaves nothing behind. */
	install: (id: ComponentId) => Promise<Result<ComponentStatus>>;
	/** Removes only what Kibo downloaded, never a system install. */
	remove: (id: ComponentId) => Promise<Result<ComponentStatus>>;
	status: (id: ComponentId) => Promise<ComponentStatus>;
};

const message = (error: Error | string): string => (error instanceof Error ? error.message : error);

/** The first file under `dir` whose path ends with `suffix`, or null. Links are not followed. */
const findFile = async (dir: string, suffix: string, depth = 6): Promise<string | null> => {
	const entries = await readdir(dir, { withFileTypes: true });
	for (const entry of entries) {
		const full = path.join(dir, entry.name);
		if (full.split(path.sep).join('/').endsWith(`/${suffix}`) && (await stat(full)).isFile()) return full;
	}
	if (depth === 0) return null;
	for (const entry of entries) {
		if (!entry.isDirectory()) continue;
		const found = await findFile(path.join(dir, entry.name), suffix, depth - 1);
		if (found !== null) return found;
	}
	return null;
};

/** Manages the optional components stored under `root`. */
export const createComponentStore = ({
	arch,
	definitions = COMPONENTS,
	extract = systemExtract,
	fetch,
	findSystem = findSystemBinary,
	onProgress,
	platform,
	root,
}: ComponentStoreOptions): ComponentStore => {
	const installing = new Map<ComponentId, AbortController>();
	const folder = (id: ComponentId) => path.join(root, id);
	const staging = (id: ComponentId) => path.join(root, `.staging-${id}`);
	const sourceOf = (id: ComponentId) => definitions[id].sources[`${platform}-${arch}`];

	const downloadedPath = async (id: ComponentId): Promise<string | null> => {
		try {
			const marker = markerSchema.parse(JSON.parse(await readFile(path.join(folder(id), MARKER), 'utf8')));
			if (marker.version !== definitions[id].version) return null;
			const binary = path.join(folder(id), marker.binary);
			return (await stat(binary)).isFile() ? binary : null;
		} catch {
			return null;
		}
	};

	const binaryPath = async (id: ComponentId): Promise<string | null> => (await findSystem(id)) ?? downloadedPath(id);

	const status = async (id: ComponentId): Promise<ComponentStatus> => {
		const source = sourceOf(id);
		const base = { downloadBytes: source?.bytes ?? 0, id, installedBytes: source?.installedBytes ?? null, source: null, version: definitions[id].version };
		if (installing.has(id)) return { ...base, state: 'installing' };
		if ((await findSystem(id)) !== null) return { ...base, source: 'system', state: 'installed' };
		if (source === undefined) return { ...base, state: 'unsupported' };
		if ((await downloadedPath(id)) !== null) return { ...base, source: 'kibo', state: 'installed' };
		return { ...base, state: 'notInstalled' };
	};

	const install = async (id: ComponentId): Promise<Result<ComponentStatus>> => {
		const source = sourceOf(id);
		const suffix = definitions[id].binary[platform];
		if (source === undefined || suffix === undefined) return fail('validation', 'components.unsupported', { detail: `No "${id}" for ${platform}-${arch}` });
		if (installing.has(id)) return fail('validation', 'components.busy', { detail: `"${id}" is already being installed` });

		const controller = new AbortController();
		const { signal } = controller;
		installing.set(id, controller);
		const work = staging(id);
		let phase: ComponentProgress['phase'] = 'download';
		try {
			await rm(work, { force: true, recursive: true });
			const target = path.join(work, 'files');
			await mkdir(target, { recursive: true });
			const archive = path.join(work, path.basename(new URL(source.url).pathname));

			let percent = -1;
			const sha256 = await download({
				fetch,
				file: archive,
				onBytes: receivedBytes => {
					// One event per percent is enough for a progress bar.
					const next = Math.floor((receivedBytes * 100) / source.bytes);
					if (next === percent) return;
					percent = next;
					onProgress({ id, phase: 'download', receivedBytes, totalBytes: source.bytes });
				},
				signal,
				url: source.url,
			});
			if (sha256 !== source.sha256) return fail('internal', 'components.checksumMismatch', { detail: `"${source.url}" has SHA-256 ${sha256}, expected ${source.sha256}` });

			phase = 'extract';
			onProgress({ id, phase, receivedBytes: source.bytes, totalBytes: source.bytes });
			await extract({ archive, format: source.format, signal, target, work });
			signal.throwIfAborted();
			const binary = await findFile(target, suffix);
			if (binary === null) return fail('internal', 'components.extractFailed', { detail: `No "${suffix}" in the files of "${id}"` });

			await writeFile(path.join(target, MARKER), JSON.stringify({ binary: path.relative(target, binary), version: definitions[id].version }));
			await rm(folder(id), { force: true, recursive: true });
			await rename(target, folder(id));
			installing.delete(id);
			return ok(await status(id));
		} catch (error) {
			const detail = message(error instanceof Error ? error : String(error));
			if (signal.aborted) return fail('validation', 'components.cancelled', { detail });
			return fail('internal', phase === 'download' ? 'components.downloadFailed' : 'components.extractFailed', { detail });
		} finally {
			installing.delete(id);
			await rm(work, { force: true, recursive: true });
		}
	};

	return {
		binaryPath,
		cancel: id => {
			const controller = installing.get(id);
			controller?.abort();
			return controller !== undefined;
		},
		cleanUp: async () => {
			for (const id of Object.keys(definitions)) await rm(path.join(root, `.staging-${id}`), { force: true, recursive: true });
		},
		dispose: () => {
			for (const controller of installing.values()) controller.abort();
		},
		install,
		remove: async id => {
			if (installing.has(id)) return fail('validation', 'components.busy', { detail: `"${id}" is being installed` });
			try {
				await rm(folder(id), { force: true, recursive: true });
				return ok(await status(id));
			} catch (error) {
				return fail('internal', 'components.removeFailed', { detail: message(error instanceof Error ? error : String(error)) });
			}
		},
		status,
	};
};
