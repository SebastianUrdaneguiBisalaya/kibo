import { copyFile, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fail, ok, type Result } from '@kibo/core';
import type { Locale } from '@kibo/i18n';
import { z } from 'zod';
import { defaultSettings, type Settings, type SettingsPatch, settingsSchema } from './schema';

const SETTINGS_FILE = 'settings.json';
const AVATAR_MIME_TYPES: Record<string, string> = { '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export type SettingsStore = {
	/** The profile picture as a data URL, or null when there is none. */
	readAvatar: () => Promise<string | null>;
	/** The saved settings; defaults when the file is missing or invalid. */
	read: () => Promise<Settings>;
	removeAvatar: () => Promise<Result<Settings>>;
	/** Copies the picture at `sourcePath` (PNG, JPG or WebP, up to 5 MB) into the settings folder. */
	setAvatar: (sourcePath: string) => Promise<Result<Settings>>;
	update: (patch: SettingsPatch) => Promise<Result<Settings>>;
};

export type SettingsStoreOptions = {
	/** Language used until the user chooses one. */
	defaultLanguage: Locale;
	/** Folder where the settings file and the profile picture live (the app's data folder). */
	dir: string;
};

/** Settings kept in `<dir>/settings.json`, validated with zod. Writes run one at a time and replace the file atomically. */
export const createSettingsStore = ({ defaultLanguage, dir }: SettingsStoreOptions): SettingsStore => {
	const file = path.join(dir, SETTINGS_FILE);
	let writes: Promise<unknown> = Promise.resolve();

	const read = async (): Promise<Settings> => {
		const defaults = defaultSettings(defaultLanguage);
		try {
			const saved = z.record(z.string(), z.json()).parse(JSON.parse(await readFile(file, 'utf8')));
			const parsed = settingsSchema.safeParse({ ...defaults, ...saved });
			return parsed.success ? parsed.data : defaults;
		} catch {
			return defaults;
		}
	};

	const write = async (settings: Settings): Promise<void> => {
		await mkdir(dir, { recursive: true });
		const temporary = `${file}.tmp`;
		await writeFile(temporary, `${JSON.stringify(settings, null, '\t')}\n`);
		await rename(temporary, file);
	};

	// Read-modify-write steps queue up so two quick changes never overwrite each other.
	const change = (apply: (current: Settings) => Promise<Result<Settings>>): Promise<Result<Settings>> => {
		const run = writes.then(async () => {
			const result = await apply(await read());
			if (result.ok) await write(result.value);
			return result;
		});
		writes = run.catch(() => undefined);
		return run;
	};

	return {
		read,
		readAvatar: async () => {
			const { avatar } = await read();
			if (avatar === null) return null;
			try {
				const mime = AVATAR_MIME_TYPES[path.extname(avatar)] ?? 'application/octet-stream';
				return `data:${mime};base64,${(await readFile(path.join(dir, avatar))).toString('base64')}`;
			} catch {
				return null;
			}
		},
		removeAvatar: () =>
			change(async current => {
				if (current.avatar !== null) await rm(path.join(dir, current.avatar), { force: true });
				return ok({ ...current, avatar: null });
			}),
		setAvatar: sourcePath =>
			change(async current => {
				const extension = path.extname(sourcePath).toLowerCase();
				if (!(extension in AVATAR_MIME_TYPES)) return fail('validation', 'settings.avatarFormat', { detail: `Unsupported picture format "${extension}"`, field: 'avatar' });
				if ((await stat(sourcePath)).size > MAX_AVATAR_BYTES)
					return fail('validation', 'settings.avatarTooLarge', { detail: 'The picture is larger than 5 MB', field: 'avatar', params: { maximum: 5 } });
				const avatar = `avatar${extension}`;
				if (current.avatar !== null && current.avatar !== avatar) await rm(path.join(dir, current.avatar), { force: true });
				await mkdir(dir, { recursive: true });
				await copyFile(sourcePath, path.join(dir, avatar));
				return ok({ ...current, avatar });
			}),
		update: patch => change(current => Promise.resolve(ok({ ...current, ...patch }))),
	};
};
