import { describe, expect, test } from 'bun:test';
import { mapLimit } from './map-limit';

describe('mapLimit', () => {
	test('never runs more than the limit at the same time, and runs every item', async () => {
		let running = 0;
		let peak = 0;
		const results = await mapLimit([1, 2, 3, 4, 5, 6], 2, async item => {
			running++;
			peak = Math.max(peak, running);
			await new Promise<void>(resolve => setTimeout(resolve, 5));
			running--;
			return item * 2;
		});
		expect(peak).toBe(2);
		expect(results.sort((a, b) => a - b)).toEqual([2, 4, 6, 8, 10, 12]);
	});

	test('handles no items and a limit larger than the items', async () => {
		expect(await mapLimit([], 3, async item => item)).toEqual([]);
		expect(await mapLimit([1], 10, async item => item)).toEqual([1]);
	});
});
