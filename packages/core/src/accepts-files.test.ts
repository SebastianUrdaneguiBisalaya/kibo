import { describe, expect, test } from 'bun:test';
import { acceptsFiles } from './accepts-files';

describe('acceptsFiles', () => {
	const pdf = { extensions: ['.pdf'] };

	test('needs every file to have one of the extensions, whatever its case', () => {
		expect(acceptsFiles(pdf, ['/in/a.PDF', 'C:\\in\\b.pdf'])).toBe(true);
		expect(acceptsFiles(pdf, ['/in/a.pdf', '/in/photo.jpg'])).toBe(false);
		expect(acceptsFiles(pdf, ['/in.pdf/readme'])).toBe(false);
	});

	test('respects the minimum and the maximum, and needs at least one file by default', () => {
		expect(acceptsFiles(pdf, [])).toBe(false);
		expect(acceptsFiles({ ...pdf, minimum: 2 }, ['/a.pdf'])).toBe(false);
		expect(acceptsFiles({ ...pdf, minimum: 2 }, ['/a.pdf', '/b.pdf'])).toBe(true);
		expect(acceptsFiles({ ...pdf, maximum: 1 }, ['/a.pdf', '/b.pdf'])).toBe(false);
	});
});
