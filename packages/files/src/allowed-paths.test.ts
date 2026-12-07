import { describe, expect, test } from 'bun:test';
import { createAllowedPaths } from './allowed-paths';

describe('createAllowedPaths', () => {
	test('accepts only the files that were allowed', () => {
		const allowed = createAllowedPaths();
		allowed.allowFile('/photos/cat.jpg');
		expect(allowed.isAllowedFile('/photos/cat.jpg')).toBe(true);
		expect(allowed.isAllowedFile('/photos/dog.jpg')).toBe(false);
	});

	test('accepts files inside an allowed folder, but not the folder as a file or its siblings', () => {
		const allowed = createAllowedPaths();
		allowed.allowFolder('/photos');
		expect(allowed.isAllowedFile('/photos/cat.jpg')).toBe(true);
		expect(allowed.isAllowedFile('/photos/trips/rome.jpg')).toBe(true);
		expect(allowed.isAllowedFile('/photos-private/cat.jpg')).toBe(false);
		expect(allowed.isAllowedFolder('/photos')).toBe(true);
		expect(allowed.isAllowedFolder('/photos/trips')).toBe(false);
	});

	test('rejects paths that escape an allowed folder with ..', () => {
		const allowed = createAllowedPaths();
		allowed.allowFolder('/photos');
		expect(allowed.isAllowedFile('/photos/../secrets/key.pem')).toBe(false);
	});

	test('allows nothing by default', () => {
		const allowed = createAllowedPaths();
		expect(allowed.isAllowedFile('/photos/cat.jpg')).toBe(false);
		expect(allowed.isAllowedFolder('/photos')).toBe(false);
	});
});
