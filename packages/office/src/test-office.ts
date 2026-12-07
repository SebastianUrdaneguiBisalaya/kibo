import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { RunOffice } from './convert';

/** Stands in for LibreOffice: writes `<name>.pdf` in `--outdir`, and fails for a document named `broken`. */
export const fakeOffice: RunOffice = async (_binary, args) => {
	const input = args.at(-1) ?? '';
	const outDir = args[args.indexOf('--outdir') + 1] ?? '';
	const { name } = path.parse(input);
	if (name === 'broken') throw new Error('LibreOffice failed');
	await mkdir(outDir, { recursive: true });
	await writeFile(path.join(outDir, `${name}.pdf`), `pdf of ${name}`);
};
