import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createSettingsStore } from './store';

let root = '';
let dir = '';

beforeEach(async () => {
	root = await mkdtemp(path.join(tmpdir(), 'kibo-settings-'));
	dir = path.join(root, 'data');
});

afterEach(async () => {
	await rm(root, { force: true, recursive: true });
});

const store = () => createSettingsStore({ defaultLanguage: 'es', dir });

const writeSettings = async (content: string) => {
	await mkdir(dir, { recursive: true });
	await writeFile(path.join(dir, 'settings.json'), content);
};

const picture = async (name: string, bytes = 8) => {
	const file = path.join(root, name);
	await writeFile(file, Buffer.alloc(bytes, 1));
	return file;
};

describe('createSettingsStore: read', () => {
	test('returns the defaults, in the default language, when the file is missing', async () => {
		expect(await store().read()).toEqual({ avatar: null, language: 'es', name: '', onboarded: false, theme: 'system' });
	});

	test('returns the defaults when the file is corrupt or holds invalid values', async () => {
		await writeSettings('{ broken');
		expect((await store().read()).theme).toBe('system');
		await writeSettings(JSON.stringify({ language: 'fr', theme: 'neon' }));
		expect(await store().read()).toEqual({ avatar: null, language: 'es', name: '', onboarded: false, theme: 'system' });
	});

	test('fills the settings missing from an older file with the defaults', async () => {
		await writeSettings(JSON.stringify({ name: 'Ana' }));
		expect(await store().read()).toEqual({ avatar: null, language: 'es', name: 'Ana', onboarded: false, theme: 'system' });
	});
});

describe('createSettingsStore: update', () => {
	test('merges the change with what is saved and keeps it', async () => {
		const settings = store();
		await settings.update({ name: 'Ana' });
		const result = await settings.update({ theme: 'dark' });
		expect(result).toEqual({ ok: true, value: { avatar: null, language: 'es', name: 'Ana', onboarded: false, theme: 'dark' } });
		expect(await store().read()).toMatchObject({ name: 'Ana', theme: 'dark' });
	});

	test('two quick changes never overwrite each other', async () => {
		const settings = store();
		await Promise.all([settings.update({ name: 'Ana' }), settings.update({ theme: 'dark' }), settings.update({ language: 'en' })]);
		expect(await settings.read()).toMatchObject({ language: 'en', name: 'Ana', theme: 'dark' });
	});
});

describe('createSettingsStore: profile picture', () => {
	test('rejects unsupported formats and pictures over 5 MB, and changes nothing', async () => {
		const settings = store();
		const gif = await settings.setAvatar(await picture('me.gif'));
		expect(gif.ok === false && gif.error.issues[0]?.key).toBe('settings.avatarFormat');
		const big = await settings.setAvatar(await picture('big.png', 5 * 1024 * 1024 + 1));
		expect(big.ok === false && big.error.issues[0]?.key).toBe('settings.avatarTooLarge');
		expect((await settings.read()).avatar).toBeNull();
	});

	test('copies the picture, and replacing it deletes the previous one', async () => {
		const settings = store();
		await settings.setAvatar(await picture('me.png'));
		expect(await readdir(dir)).toContain('avatar.png');
		expect((await settings.readAvatar())?.startsWith('data:image/png;base64,')).toBe(true);

		await settings.setAvatar(await picture('me.jpg'));
		const files = await readdir(dir);
		expect(files).toContain('avatar.jpg');
		expect(files).not.toContain('avatar.png');
		expect((await settings.read()).avatar).toBe('avatar.jpg');
	});

	test('removing the picture deletes its file and clears the setting', async () => {
		const settings = store();
		await settings.setAvatar(await picture('me.png'));
		const result = await settings.removeAvatar();
		expect(result.ok && result.value.avatar).toBeNull();
		expect(await readdir(dir)).toEqual(['settings.json']);
		expect(await settings.readAvatar()).toBeNull();
	});
});
