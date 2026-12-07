import { describe, expect, test } from 'bun:test';
import { isFromOrigin } from './is-from-origin';

describe('isFromOrigin', () => {
	test('accepts only the scheme and host of the origin', () => {
		const fromApp = (url: string) => isFromOrigin(url, 'app://kibo');
		expect(fromApp('app://kibo/')).toBe(true);
		expect(fromApp('app://kibo/settings')).toBe(true);
		expect(fromApp('app://other/')).toBe(false);
		expect(fromApp('https://kibo/')).toBe(false);
		expect(fromApp('file:///kibo')).toBe(false);
		expect(fromApp('not a url')).toBe(false);
	});
});
