import { describe, expect, test } from 'bun:test';
import { applyTaskEvent, EMPTY_TASK, filePercent, totalSizes } from './view';

describe('applyTaskEvent', () => {
	test('keeps the progress of each file and how the task ended', () => {
		const started = applyTaskEvent(EMPTY_TASK, { file: '/a.pdf', state: 'working', step: null, taskId: 't', type: 'progress' });
		const both = applyTaskEvent(started, { file: '/b.pdf', state: 'done', step: null, taskId: 't', type: 'progress' });
		const ended = applyTaskEvent(both, { error: null, issues: [], outputs: [], status: 'done', taskId: 't', type: 'finished' });

		expect(ended).toEqual({
			files: { '/a.pdf': { file: '/a.pdf', state: 'working', step: null }, '/b.pdf': { file: '/b.pdf', state: 'done', step: null } },
			finished: { error: null, issues: [], outputs: [], status: 'done' },
		});
		expect(EMPTY_TASK).toEqual({ files: {}, finished: null });
	});
});

describe('filePercent', () => {
	test('is 0 while waiting, unknown without steps, and full once done or failed', () => {
		const file = '/a.pdf';
		expect(filePercent(undefined)).toBe(0);
		expect(filePercent({ file, state: 'working', step: null })).toBeNull();
		expect(filePercent({ file, state: 'working', step: { done: 1, total: 3 } })).toBe(33);
		expect(filePercent({ file, state: 'done', step: null })).toBe(100);
		expect(filePercent({ file, state: 'failed', step: null })).toBe(100);
	});
});

describe('totalSizes', () => {
	const output = (inputBytes: number, outputBytes: number) => ({ inputBytes, inputs: ['/in'], outputBytes, path: '/out' });

	test('adds up the sizes and the percentage saved', () => {
		expect(totalSizes([output(100, 20), output(300, 100)])).toEqual({ inputBytes: 400, outputBytes: 120, savedPercent: 70 });
	});

	test('never saves a negative percentage nor divides by zero', () => {
		expect(totalSizes([output(100, 150)]).savedPercent).toBe(0);
		expect(totalSizes([]).savedPercent).toBe(0);
	});
});
