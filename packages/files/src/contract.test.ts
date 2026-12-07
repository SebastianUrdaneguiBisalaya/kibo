import { describe, expect, test } from 'bun:test';
import { thumbnailsInputSchema } from './contract';

describe('thumbnailsInputSchema', () => {
	test('takes 1 to 20 pages, counted from 1', () => {
		const parse = (pages: number[]) => thumbnailsInputSchema.safeParse({ pages, path: '/a.pdf' }).success;
		const twenty = Array.from({ length: 20 }, (_, index) => index + 1);
		expect(parse(twenty)).toBe(true);
		expect(parse([...twenty, 21])).toBe(false);
		expect(parse([])).toBe(false);
		expect(parse([0])).toBe(false);
	});
});
