import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { firstUsable } from './system';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-system-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

describe('firstUsable', () => {
	test('skips missing files and links into Snap or Flatpak', async () => {
		const targets = ['snap', 'flatpak'].map(sandbox => path.join(dir, sandbox, 'soffice'));
		const links = [];
		for (const [index, target] of targets.entries()) {
			await mkdir(path.dirname(target));
			await writeFile(target, 'fake');
			const link = path.join(dir, `link-${index}`);
			await symlink(target, link);
			links.push(link);
		}
		const real = path.join(dir, 'soffice');
		await writeFile(real, 'fake');

		expect(await firstUsable([path.join(dir, 'missing'), ...links, real])).toBe(real);
		expect(await firstUsable(links)).toBeNull();
	});
});
