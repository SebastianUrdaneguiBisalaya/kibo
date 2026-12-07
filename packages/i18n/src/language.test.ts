import { describe, expect, test } from 'bun:test';
import { resolveLanguage } from './index';

describe('resolveLanguage', () => {
	test('keeps a chosen language, follows the computer with system and falls back to English', () => {
		expect(resolveLanguage('en', 'es-PE')).toBe('en');
		expect(resolveLanguage('system', 'es-PE')).toBe('es');
		expect(resolveLanguage('system', 'fr-FR')).toBe('en');
	});
});
