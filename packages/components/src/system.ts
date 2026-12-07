import { readdir, realpath, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import type { ComponentId } from './contract';

export type FindSystemBinary = (id: ComponentId) => Promise<string | null>;

type System = { env: Record<string, string | undefined>; home: string; platform: string };

// The folders the official installers and the Linux distributions use.
const libreOfficePaths = async ({ env, home, platform }: System): Promise<string[]> => {
	if (platform === 'darwin') return ['/Applications', path.join(home, 'Applications')].map(dir => path.join(dir, 'LibreOffice.app/Contents/MacOS/soffice'));
	if (platform === 'win32') {
		return [env.ProgramFiles, env['ProgramFiles(x86)']].flatMap(dir => (dir === undefined ? [] : [path.join(dir, 'LibreOffice', 'program', 'soffice.exe')]));
	}
	// The packages from libreoffice.org go to `/opt/libreofficeX.Y`.
	const opt = await readdir('/opt').catch(() => []);
	return ['/usr/bin/soffice', '/usr/bin/libreoffice', '/usr/local/bin/soffice', ...opt.filter(entry => entry.startsWith('libreoffice')).map(entry => path.join('/opt', entry, 'program/soffice'))];
};

/**
 * Returns the first of `candidates` that is a file, or null. Snap and Flatpak builds are skipped: their sandbox cannot
 * reach the temporary folders a conversion uses.
 */
export const firstUsable = async (candidates: string[]): Promise<string | null> => {
	for (const candidate of candidates) {
		try {
			const real = await realpath(candidate);
			if (/[/\\](snap|flatpak)([/\\]|$)/.test(real)) continue;
			if ((await stat(real)).isFile()) return candidate;
		} catch {
			// Not there: try the next one.
		}
	}
	return null;
};

/** The program the user already has installed for a component, or null. */
export const findSystemBinary: FindSystemBinary = async () => firstUsable(await libreOfficePaths({ env: process.env, home: homedir(), platform: process.platform }));
