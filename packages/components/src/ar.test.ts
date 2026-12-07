import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { extractDebData } from './ar';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-ar-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

// A member as `dpkg-deb` writes it: a 60 byte header, the data and a padding byte after an odd length.
const member = (name: string, data: string): string =>
	`${name.padEnd(16)}${'0'.padEnd(12)}${'0'.padEnd(6)}${'0'.padEnd(6)}${'100644'.padEnd(8)}${String(data.length).padEnd(10)}\`\n${data}${data.length % 2 ? '\n' : ''}`;

describe('extractDebData', () => {
	test('writes the data archive, skipping the members before it', async () => {
		const deb = path.join(dir, 'a.deb');
		await writeFile(deb, `!<arch>\n${member('debian-binary', '2.0\n')}${member('control.tar.xz', 'odd')}${member('data.tar.xz', 'the files')}`);
		const data = await extractDebData(deb, dir);
		expect(data).toBe(path.join(dir, 'data.tar.xz'));
		expect(await readFile(data, 'utf8')).toBe('the files');
	});

	test('rejects a file that is not a package', async () => {
		const deb = path.join(dir, 'bad.deb');
		await writeFile(deb, 'not a package');
		expect(extractDebData(deb, dir)).rejects.toThrow();
	});
});
