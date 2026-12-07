import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PDFDocument } from '@cantoo/pdf-lib';
import type { Result } from '@kibo/core';
import { protectPdf, unlockPdf } from './password';
import { unlockPdfsTask } from './task';

// Starts with a dash, to check it is not read as an option.
const PASSWORD = '--contraseña 1';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-pdf-password-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

const at = (name: string): string => path.join(dir, name);

const writePlain = async (): Promise<string> => {
	const document = await PDFDocument.create();
	document.addPage();
	document.addPage();
	document.setTitle('Contract');
	document.getForm().createTextField('signer').addToPage(document.getPage(0));
	await writeFile(at('plain.pdf'), await document.save());
	return at('plain.pdf');
};

const writeLocked = async (): Promise<string> => {
	await protectPdf({ input: await writePlain(), output: at('locked.pdf'), password: PASSWORD });
	return at('locked.pdf');
};

const keyOf = (result: Result<{ output: string }>) => (result.ok ? null : result.error.issues[0]?.key);

describe('protectPdf and unlockPdf', () => {
	test('protects and unlocks keeping the pages, title and form', async () => {
		const locked = await writeLocked();
		expect((await PDFDocument.load(await readFile(locked), { ignoreEncryption: true })).isEncrypted).toBe(true);

		const result = await unlockPdf({ input: locked, output: at('open.pdf'), password: PASSWORD });
		expect(result.ok).toBe(true);
		const open = await PDFDocument.load(await readFile(at('open.pdf')), { updateMetadata: false });
		expect(open.getPageCount()).toBe(2);
		expect(open.getTitle()).toBe('Contract');
		expect(
			open
				.getForm()
				.getFields()
				.map(field => field.getName())
		).toEqual(['signer']);
	});

	test('says why it cannot, and saves nothing', async () => {
		const locked = await writeLocked();
		const plain = at('plain.pdf');
		const output = at('out.pdf');
		expect(keyOf(await unlockPdf({ input: locked, output, password: 'wrong' }))).toBe('pdf.wrongPassword');
		expect(keyOf(await unlockPdf({ input: plain, output, password: PASSWORD }))).toBe('pdf.notProtected');
		expect(keyOf(await protectPdf({ input: locked, output, password: PASSWORD }))).toBe('pdf.alreadyProtected');
		expect((await readdir(dir)).sort()).toEqual(['locked.pdf', 'plain.pdf']);
	});
});

describe('unlockPdfsTask', () => {
	test('names the result, goes on after a failure and keeps the password out of the errors', async () => {
		const locked = await writeLocked();
		const plain = at('plain.pdf');
		const result = await unlockPdfsTask({ outputDir: null, password: PASSWORD, paths: [plain, locked] }, () => undefined);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.outputs.map(output => path.basename(output.path))).toEqual(['locked-unlocked.pdf']);
		expect(result.value.issues.map(issue => [issue.key, issue.field])).toEqual([['pdf.notProtected', plain]]);

		const failed = await unlockPdfsTask({ outputDir: null, password: 'my-secret', paths: [locked] }, () => undefined);
		expect(failed.ok).toBe(false);
		expect(JSON.stringify(failed)).not.toContain('my-secret');
	});
});
