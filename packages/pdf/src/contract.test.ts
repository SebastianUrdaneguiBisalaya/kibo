import { describe, expect, test } from 'bun:test';
import { isValidRange } from './contract';

describe('isValidRange', () => {
	test('accepts whole pages of the PDF, first and last included', () => {
		expect(isValidRange({ from: 1, to: 5 }, 5)).toBe(true);
		expect(isValidRange({ from: 3, to: 3 }, 5)).toBe(true);
	});

	test.each([
		['backwards', 4, 2],
		['past the last page', 1, 6],
		['from page 0', 0, 2],
		['not whole', 1.5, 2],
		['empty or not a number', Number(''), Number.NaN],
	])('rejects a range that is %s', (_name, from, to) => {
		expect(isValidRange({ from, to }, 5)).toBe(false);
	});
});
