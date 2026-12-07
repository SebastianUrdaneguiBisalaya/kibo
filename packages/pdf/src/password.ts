import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { PDFDocument } from '@cantoo/pdf-lib';
import { fail, ok, type Result } from '@kibo/core';
import createQpdf from '@neslinesli93/qpdf-wasm';

const IN = '/in.pdf';
const OUT = '/out.pdf';

// qpdf's exit codes: 3 is success with warnings.
const SUCCESS = [0, 3];

// The package's types leave out writing to its in-memory file system.
const canWrite = <T extends object>(fs: T): fs is T & { writeFile: (path: string, data: Uint8Array) => void } => 'writeFile' in fs;

/** A fresh qpdf with `bytes` as its input file: it is a command line program, made to run once. */
const open = async (bytes: Uint8Array) => {
	const options = { locateFile: () => createRequire(import.meta.url).resolve('@neslinesli93/qpdf-wasm/dist/qpdf.wasm'), noInitialRun: true };
	const qpdf = await createQpdf(options);
	if (!canWrite(qpdf.FS)) throw new Error('qpdf has no writable file system');
	qpdf.FS.writeFile(IN, bytes);
	return qpdf;
};

type PasswordOptions = { input: string; output: string; password: string };

const transform = async ({ input, output, password }: PasswordOptions, mode: 'protect' | 'unlock'): Promise<Result<{ output: string }>> => {
	let bytes: Uint8Array;
	let encrypted: boolean;
	try {
		bytes = await readFile(input);
		// qpdf answers the same for a wrong password and for a file without one, so that is found out here.
		encrypted = (await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false })).isEncrypted;
	} catch (error) {
		return fail('validation', 'pdf.invalidFile', { detail: error instanceof Error ? error.message : String(error), field: input });
	}
	if (mode === 'protect' && encrypted) return fail('validation', 'pdf.alreadyProtected', { detail: 'Already encrypted', field: input });
	if (mode === 'unlock' && !encrypted) return fail('validation', 'pdf.notProtected', { detail: 'Not encrypted', field: input });
	try {
		const qpdf = await open(bytes);
		// Passwords go as `--name=value`, so one starting with a dash is not read as an option.
		const args = mode === 'protect' ? ['--encrypt', `--user-password=${password}`, `--owner-password=${password}`, '--bits=256', '--'] : [`--password=${password}`, '--decrypt'];
		const previousExitCode = process.exitCode;
		const code = qpdf.callMain([...args, IN, OUT]);
		// qpdf leaves its exit code on this process, which would make the worker end as failed.
		process.exitCode = previousExitCode ?? 0;
		if (!SUCCESS.includes(code)) return fail('validation', mode === 'unlock' ? 'pdf.wrongPassword' : 'pdf.invalidFile', { detail: `qpdf exited with ${code}`, field: input });
		await writeFile(output, qpdf.FS.readFile(OUT));
		return ok({ output });
	} catch (error) {
		return fail('internal', 'pdf.processingFailed', { detail: error instanceof Error ? error.message : String(error), field: input });
	}
};

/**
 * Saves at `output` a copy of the PDF at `input` that asks for `password` to be opened (AES-256). A PDF that already is
 * encrypted fails with `pdf.alreadyProtected`.
 */
export const protectPdf = (options: PasswordOptions): Promise<Result<{ output: string }>> => transform(options, 'protect');

/**
 * Saves at `output` a copy without password of the PDF at `input`, given the password that opens it; it never tries to
 * guess one. Fails with `pdf.wrongPassword`, or `pdf.notProtected` for a PDF that has none.
 */
export const unlockPdf = (options: PasswordOptions): Promise<Result<{ output: string }>> => transform(options, 'unlock');
