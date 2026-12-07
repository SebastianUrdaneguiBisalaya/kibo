import { access } from 'node:fs/promises';
import path from 'node:path';

export type OutputPathOptions = {
	/** Replaces the input's extension, with its dot (for example `.pdf` for a conversion). */
	extension?: string;
	/** The file being processed. */
	input: string;
	/** Folder to save in; by default, the input's own folder. */
	outputDir?: string;
	/** Added to the file name before the extension (for example `-compressed`). */
	suffix: string;
};

/** True when something already exists at `filePath`. */
export const fileExists = async (filePath: string): Promise<boolean> => {
	try {
		await access(filePath);
		return true;
	} catch {
		return false;
	}
};

/**
 * Where to save the result for `input`: next to it (or in `outputDir`) with the suffix, for example `photo.jpg` →
 * `photo-compressed.jpg`. An existing file is never overwritten: a number is added instead (`photo-compressed-1.jpg`).
 */
export const outputPath = async ({ extension, input, outputDir, suffix }: OutputPathOptions, exists: (filePath: string) => Promise<boolean> = fileExists): Promise<string> => {
	const { dir, ext, name } = path.parse(input);
	const folder = outputDir ?? dir;
	const finalExtension = extension ?? ext;
	for (let attempt = 0; ; attempt++) {
		const candidate = path.join(folder, `${name}${suffix}${attempt === 0 ? '' : `-${attempt}`}${finalExtension}`);
		if (!(await exists(candidate))) return candidate;
	}
};
