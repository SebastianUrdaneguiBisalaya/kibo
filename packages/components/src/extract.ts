import { execFile } from 'node:child_process';
import { mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { extractDebData } from './ar';
import type { ArchiveFormat } from './sources';

const execute = promisify(execFile);

export type Extract = (options: { archive: string; format: ArchiveFormat; signal: AbortSignal; target: string; work: string }) => Promise<void>;

const run = async (command: string, args: string[], signal?: AbortSignal): Promise<void> => {
	await execute(command, args, { maxBuffer: 16 * 1024 * 1024, signal, windowsHide: true });
};

// Mounts the disk image, copies the app out and unmounts it, even when the copy fails or is cancelled.
const extractDmg: Extract = async ({ archive, signal, target, work }) => {
	const mount = path.join(work, 'mount');
	await mkdir(mount);
	await run('hdiutil', ['attach', '-nobrowse', '-readonly', '-mountpoint', mount, archive], signal);
	try {
		const app = (await readdir(mount)).find(entry => entry.endsWith('.app'));
		if (app === undefined) throw new Error('The disk image has no application');
		await run('ditto', [path.join(mount, app), path.join(target, app)], signal);
	} finally {
		await run('hdiutil', ['detach', '-force', mount]);
	}
};

// An administrative install only unpacks the files: nothing is registered on the system and no administrator is needed.
const extractMsi: Extract = async ({ archive, signal, target }) => {
	await run('msiexec', ['/a', archive, '/qn', `TARGETDIR=${target}`], signal);
};

// The tarball holds one `.deb` per part in `DEBS/`; each one's files are unpacked into the same folder.
const extractDebTarball: Extract = async ({ archive, signal, target, work }) => {
	const unpacked = path.join(work, 'debs');
	await mkdir(unpacked);
	await run('tar', ['-xzf', archive, '-C', unpacked], signal);
	const debs = (await readdir(unpacked, { recursive: true })).filter(entry => entry.endsWith('.deb') && path.basename(path.dirname(entry)) === 'DEBS');
	if (debs.length === 0) throw new Error('The download has no packages');
	for (const deb of debs) {
		const data = await extractDebData(path.join(unpacked, deb), work);
		await run('tar', ['-xf', data, '-C', target], signal);
		await rm(data);
	}
};

const EXTRACTORS: Record<ArchiveFormat, Extract> = { 'deb-tarball': extractDebTarball, dmg: extractDmg, msi: extractMsi };

/** Unpacks `archive` into `target` (both absolute) with the system's own tools, using `work` for temporary files. Nothing is installed on the system. */
export const extract: Extract = options => EXTRACTORS[options.format](options);
