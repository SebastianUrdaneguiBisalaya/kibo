import { execFile } from 'node:child_process';
import { constants, copyFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { fail, ok, type Result } from '@kibo/core';
import { fileExists } from '@kibo/files';
import { OFFICE_EXTENSIONS } from './contract';

const execute = promisify(execFile);

const TIMEOUT_MS = 5 * 60 * 1000;

/** Runs the program and waits for it to end; throws when it fails or is stopped. */
export type RunOffice = (binary: string, args: string[]) => Promise<void>;

const runOffice: RunOffice = async (binary, args) => {
	// On Windows `soffice.com`, next to `soffice.exe`, is the one that waits for the conversion to end.
	const console = binary.replace(/\.exe$/i, '.com');
	const program = console !== binary && (await fileExists(console)) ? console : binary;
	await execute(program, args, { maxBuffer: 16 * 1024 * 1024, timeout: TIMEOUT_MS, windowsHide: true });
};

export type ConvertOfficeOptions = {
	binary: string;
	input: string;
	/** Where to save the PDF; it must not exist. */
	output: string;
	run?: RunOffice;
	/** Folder for the temporary files; each conversion uses its own subfolder and removes it. */
	tempDir: string;
};

/**
 * Converts the Word document or PowerPoint presentation at `input` (`.doc`, `.docx`, `.ppt` or `.pptx`) into the PDF `output` with LibreOffice. Every conversion
 * has its own LibreOffice profile, so it works while the user has LibreOffice open. Fails with
 * `office.unsupportedFormat` or `office.conversionFailed`, saving nothing.
 */
export const convertOfficeToPdf = async ({ binary, input, output, run = runOffice, tempDir }: ConvertOfficeOptions): Promise<Result<{ output: string }>> => {
	const extension = path.extname(input).toLowerCase();
	if (!OFFICE_EXTENSIONS.some(office => office === extension)) return fail('validation', 'office.unsupportedFormat', { detail: `Unsupported format "${extension}"`, field: input });

	let work: string | undefined;
	try {
		await mkdir(tempDir, { recursive: true });
		work = await mkdtemp(path.join(tempDir, 'office-'));
		const outDir = path.join(work, 'out');
		const profile = pathToFileURL(path.join(work, 'profile')).href;
		await run(binary, ['--headless', '--norestore', '--nolockcheck', '--nodefault', '--nofirststartwizard', `-env:UserInstallation=${profile}`, '--convert-to', 'pdf', '--outdir', outDir, input]);
		// LibreOffice can end without an error and without a PDF, so the file is what tells it worked.
		await copyFile(path.join(outDir, `${path.parse(input).name}.pdf`), output, constants.COPYFILE_EXCL);
		return ok({ output });
	} catch (error) {
		return fail('internal', 'office.conversionFailed', { detail: error instanceof Error ? error.message : String(error), field: input });
	} finally {
		if (work !== undefined) await rm(work, { force: true, maxRetries: 5, recursive: true });
	}
};
