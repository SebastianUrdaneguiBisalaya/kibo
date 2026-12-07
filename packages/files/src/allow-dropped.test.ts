import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { allowDroppedFiles } from './allow-dropped';
import { createAllowedPaths } from './allowed-paths';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-drop-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

describe('allowDroppedFiles', () => {
	test('allows files and leaves out folders and missing paths', async () => {
		const file = path.join(dir, 'a.pdf');
		const folder = path.join(dir, 'folder');
		const missing = path.join(dir, 'missing.pdf');
		await writeFile(file, 'x');
		await mkdir(folder);
		const allowed = createAllowedPaths();

		expect(await allowDroppedFiles(allowed, [folder, file, missing])).toEqual([file]);
		expect(allowed.isAllowedFile(file)).toBe(true);
		expect(allowed.isAllowedFile(path.join(folder, 'inside.pdf'))).toBe(false);
		expect(allowed.isAllowedFile(missing)).toBe(false);
	});
});
