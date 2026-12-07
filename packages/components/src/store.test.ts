import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { DownloadFetch } from './download';
import type { Extract } from './extract';
import { type ComponentStoreOptions, createComponentStore } from './store';

const ARCHIVE = 'fake archive';
let root = '';

beforeEach(async () => {
	root = await mkdtemp(path.join(tmpdir(), 'kibo-components-'));
});

afterEach(async () => {
	await rm(root, { force: true, recursive: true });
});

const extract: Extract = async ({ target }) => {
	await mkdir(path.join(target, 'program'));
	await writeFile(path.join(target, 'program', 'soffice'), 'fake');
};

const createStore = (options: Partial<ComponentStoreOptions> = {}, sha256 = createHash('sha256').update(ARCHIVE).digest('hex')) =>
	createComponentStore({
		arch: 'x64',
		definitions: {
			libreoffice: {
				binary: { linux: 'program/soffice' },
				sources: { 'linux-x64': { bytes: ARCHIVE.length, format: 'deb-tarball', sha256, url: 'https://example.test/office.tar.gz' } },
				version: '1',
			},
		},
		extract,
		fetch: async () => new Response(ARCHIVE),
		findSystem: async () => null,
		onProgress: () => undefined,
		platform: 'linux',
		root,
		...options,
	});

describe('createComponentStore', () => {
	test('installs the component and removes it', async () => {
		const store = createStore();
		expect(await store.status('libreoffice')).toMatchObject({ source: null, state: 'notInstalled' });

		const installed = await store.install('libreoffice');
		expect(installed.ok && installed.value).toMatchObject({ source: 'kibo', state: 'installed' });
		expect(await store.binaryPath('libreoffice')).toBe(path.join(root, 'libreoffice', 'program', 'soffice'));
		expect(await readdir(root)).toEqual(['libreoffice']);

		const removed = await store.remove('libreoffice');
		expect(removed.ok && removed.value.state).toBe('notInstalled');
		expect(await readdir(root)).toEqual([]);
	});

	const failing: DownloadFetch = async () => new Response('', { status: 404 });

	test.each([
		['a wrong checksum', 'components.checksumMismatch', () => createStore({}, '0')],
		['a failed download', 'components.downloadFailed', () => createStore({ fetch: failing })],
	])('leaves nothing behind after %s', async (_name, key, make) => {
		const result = await make().install('libreoffice');
		expect(result.ok || result.error.issues[0]?.key).toBe(key);
		expect(await readdir(root)).toEqual([]);
	});

	test('leaves nothing behind when the install is cancelled', async () => {
		const store = createStore({
			extract: async options => {
				await extract(options);
				store.cancel('libreoffice');
			},
		});
		const result = await store.install('libreoffice');
		expect(result.ok || result.error.issues[0]?.key).toBe('components.cancelled');
		expect(await readdir(root)).toEqual([]);
	});

	test('prefers the program already on the system and never removes it', async () => {
		const system = path.join(root, 'system-soffice');
		await writeFile(system, 'fake');
		const store = createStore({ findSystem: async () => system });

		expect(await store.status('libreoffice')).toMatchObject({ source: 'system', state: 'installed' });
		expect(await store.binaryPath('libreoffice')).toBe(system);
		await store.remove('libreoffice');
		expect(await readdir(root)).toEqual(['system-soffice']);
	});
});
