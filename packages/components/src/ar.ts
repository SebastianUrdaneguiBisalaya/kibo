import { open, writeFile } from 'node:fs/promises';
import path from 'node:path';

const MAGIC = '!<arch>\n';
const HEADER_BYTES = 60;

/**
 * Writes the `data.tar.*` member of a Debian package into `dir` and returns its path. A `.deb` is a plain `ar` archive;
 * reading it here means distributions without `dpkg` or `binutils` can still install the component.
 */
export const extractDebData = async (deb: string, dir: string): Promise<string> => {
	const handle = await open(deb, 'r');
	try {
		const { size } = await handle.stat();
		const magic = Buffer.alloc(MAGIC.length);
		await handle.read(magic, 0, magic.length, 0);
		if (magic.toString('latin1') !== MAGIC) throw new Error(`${deb} is not a Debian package`);

		const header = Buffer.alloc(HEADER_BYTES);
		for (let offset = MAGIC.length; offset + HEADER_BYTES <= size; ) {
			await handle.read(header, 0, HEADER_BYTES, offset);
			const name = header.toString('latin1', 0, 16).trim().replace(/\/$/, '');
			const length = Number(header.toString('latin1', 48, 58).trim());
			if (!Number.isInteger(length) || length < 0) break;
			if (name.startsWith('data.tar')) {
				const data = Buffer.alloc(length);
				await handle.read(data, 0, length, offset + HEADER_BYTES);
				const target = path.join(dir, path.basename(name));
				await writeFile(target, data);
				return target;
			}
			// Members start on even offsets.
			offset += HEADER_BYTES + length + (length % 2);
		}
		throw new Error(`${deb} has no data archive`);
	} finally {
		await handle.close();
	}
};
