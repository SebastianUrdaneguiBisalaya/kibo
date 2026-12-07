import { describe, expect, test } from 'bun:test';
import { translate, translateIssue } from './messages';

describe('translate', () => {
	test('replaces the parameters in the text', () => {
		expect(translate('es', 'pdf.invalidPage', { page: 9, pages: 3 })).toBe('La página 9 no existe: el PDF tiene 3 páginas.');
	});
});

describe('translateIssue', () => {
	test('translates a known key, groups rejected input and falls back for an unknown key', () => {
		const issue = (key: string) => translateIssue('en', { key, params: {} });
		expect(issue('pdf.notSmaller')).toBe('This PDF is already optimized.');
		expect(issue('validation.too_small')).toBe('Check the information and try again.');
		expect(issue('something.new')).toBe('Something went wrong. Try again.');
	});
});
