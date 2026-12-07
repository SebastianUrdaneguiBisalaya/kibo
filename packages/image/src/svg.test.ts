import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { optimizeSvg } from './svg';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-svg-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

const verbose = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<!-- Generator: Some Editor 1.0 -->
<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
  <metadata>lots of editor metadata that nobody needs</metadata>
  <circle cx="50.000000" cy="50.000000" r="40.000000" fill="#ff0000" stroke="#000000" stroke-width="2.000000"/>
</svg>
`;

describe('optimizeSvg', () => {
	test('makes an SVG with metadata and extra decimals smaller and keeps it an SVG', async () => {
		const input = path.join(dir, 'a.svg');
		const output = path.join(dir, 'out.svg');
		await writeFile(input, verbose);
		const result = await optimizeSvg({ input, output });
		expect(result.ok).toBe(true);
		if (result.ok) expect(result.value.outputBytes).toBeLessThan(result.value.inputBytes);
		const optimized = await readFile(output, 'utf8');
		expect(optimized.startsWith('<svg')).toBe(true);
		expect(optimized).toContain('<circle');
		expect(optimized).not.toContain('metadata');
	});

	test('does not save a result that is not smaller, and says so', async () => {
		const input = path.join(dir, 'tiny.svg');
		await writeFile(input, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path d="M0 0h1v1z"/></svg>');
		const result = await optimizeSvg({ input, output: path.join(dir, 'out.svg') });
		expect(result.ok === false && result.error.issues[0]?.key).toBe('image.notSmaller');
		expect(await readdir(dir)).toEqual(['tiny.svg']);
	});

	test('reports an invalid SVG with its error key, without throwing or leaving a file', async () => {
		const input = path.join(dir, 'broken.svg');
		await writeFile(input, '<svg><oops');
		const result = await optimizeSvg({ input, output: path.join(dir, 'out.svg') });
		expect(result.ok === false && result.error.issues[0]?.key).toBe('image.processingFailed');
		expect(await readdir(dir)).toEqual(['broken.svg']);
	});
});
