import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { FileProgress, TaskHandler } from '@kibo/tasks';
import { compressPdfsTask, mergePdfsTask, splitPdfTask } from './task';
import { writeImagePdf, writeTestPdf } from './test-pdfs';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-pdf-progress-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

/** Runs a task and returns its reports as `name state done/total`. */
const reportsOf = async (task: TaskHandler, input: Parameters<TaskHandler>[0]): Promise<string[]> => {
	const reports: string[] = [];
	await task(input, ({ file, state, step }: FileProgress) => reports.push(`${path.basename(file)} ${state}${step ? ` ${step.done}/${step.total}` : ''}`));
	return reports;
};

const writeBroken = async (): Promise<string> => {
	const broken = path.join(dir, 'broken.pdf');
	await writeFile(broken, 'not a pdf');
	return broken;
};

describe('PDF task progress', () => {
	test('a merge reports each file and marks the corrupt one as failed', async () => {
		const paths = [await writeTestPdf(path.join(dir, 'a.pdf'), [100]), await writeBroken()];
		expect(await reportsOf(mergePdfsTask, { outputDir: null, pages: paths.map(file => ({ page: 1, path: file })) })).toEqual([
			'a.pdf working',
			'a.pdf done',
			'broken.pdf working',
			'broken.pdf failed',
		]);
	});

	test('a split reports a step per part', async () => {
		const input = await writeTestPdf(path.join(dir, 'doc.pdf'), [100, 110]);
		const ranges = [
			{ from: 1, to: 1 },
			{ from: 2, to: 2 },
		];
		expect(await reportsOf(splitPdfTask, { outputDir: null, path: input, ranges })).toEqual(['doc.pdf working 0/2', 'doc.pdf working 1/2', 'doc.pdf working 2/2', 'doc.pdf done']);
	});

	test('a compression reports a step per image', async () => {
		const input = await writeImagePdf(path.join(dir, 'big.pdf'), 2);
		expect(await reportsOf(compressPdfsTask, { outputDir: null, paths: [input], quality: 50 })).toEqual(['big.pdf working', 'big.pdf working 1/2', 'big.pdf working 2/2', 'big.pdf done']);
	});

	test('a file that cannot get smaller is done, a broken one is failed', async () => {
		const paths = [await writeTestPdf(path.join(dir, 'text.pdf'), [100]), await writeBroken()];
		expect(await reportsOf(compressPdfsTask, { outputDir: null, paths, quality: 50 })).toEqual(['text.pdf working', 'text.pdf done', 'broken.pdf working', 'broken.pdf failed']);
	});
});
