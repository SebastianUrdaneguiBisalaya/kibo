import type { ComponentId } from './contract';

export type ArchiveFormat = 'deb-tarball' | 'dmg' | 'msi';

/** One official download: where it is, how big it is and the SHA-256 it must have. */
export type ComponentSource = {
	bytes: number;
	format: ArchiveFormat;
	/** Measured size of the extracted files; absent until measured. */
	installedBytes?: number;
	sha256: string;
	url: string;
};

export type ComponentDefinition = {
	/** The end of the program's path inside the extracted files, per `process.platform`. */
	binary: Record<string, string>;
	/** Keyed by `${process.platform}-${process.arch}`. */
	sources: Record<string, ComponentSource>;
	version: string;
};

// The archive keeps every release for good, unlike the "stable" folder, so a pinned version never disappears.
const LIBREOFFICE_ARCHIVE = 'https://downloadarchive.documentfoundation.org/libreoffice/old/25.8.7.3';

export const COMPONENTS: Record<ComponentId, ComponentDefinition> = {
	libreoffice: {
		binary: { darwin: 'Contents/MacOS/soffice', linux: 'program/soffice', win32: 'program/soffice.exe' },
		sources: {
			'darwin-arm64': {
				bytes: 299584229,
				format: 'dmg',
				// 816 MiB, measured on macOS arm64.
				installedBytes: 855_638_016,
				sha256: 'e7556aa61e282f89578ebaf35afdb09c94dcf9d6ee7c137004377bee81a6e900',
				url: `${LIBREOFFICE_ARCHIVE}/mac/aarch64/LibreOffice_25.8.7.3_MacOS_aarch64.dmg`,
			},
			'darwin-x64': {
				bytes: 311430855,
				format: 'dmg',
				sha256: '110439f207b5e420d7c8e441180c8374431761d549a1c14b584045ac56cd71c5',
				url: `${LIBREOFFICE_ARCHIVE}/mac/x86_64/LibreOffice_25.8.7.3_MacOS_x86-64.dmg`,
			},
			'linux-x64': {
				bytes: 212886122,
				format: 'deb-tarball',
				sha256: '7f4d7b2e36921eec5122c655249a24cc88935ee357e8261fd3bccd15aa1f7b9f',
				url: `${LIBREOFFICE_ARCHIVE}/deb/x86_64/LibreOffice_25.8.7.3_Linux_x86-64_deb.tar.gz`,
			},
			'win32-x64': {
				bytes: 366170112,
				format: 'msi',
				sha256: 'ecdb65e76f5e91dc198b8c8dce5b5d6e1eb12fea6023553e52b591afd10b619d',
				url: `${LIBREOFFICE_ARCHIVE}/win/x86_64/LibreOffice_25.8.7.3_Win_x86-64.msi`,
			},
		},
		version: '25.8.7.3',
	},
};
