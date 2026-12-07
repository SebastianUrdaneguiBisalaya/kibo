import { createHash } from 'node:crypto';
import { open } from 'node:fs/promises';

export type DownloadFetch = (url: string, init: { signal: AbortSignal }) => Promise<Response>;

type DownloadOptions = {
	fetch: DownloadFetch;
	file: string;
	onBytes: (received: number) => void;
	signal: AbortSignal;
	url: string;
};

/** Streams `url` into `file`, never holding it whole in memory, and returns the SHA-256 of what was written. Throws on a failed or aborted download. */
export const download = async ({ fetch, file, onBytes, signal, url }: DownloadOptions): Promise<string> => {
	const response = await fetch(url, { signal });
	if (!response.ok || response.body === null) throw new Error(`${url} answered ${response.status}`);
	const hash = createHash('sha256');
	const handle = await open(file, 'w');
	const reader = response.body.getReader();
	let received = 0;
	try {
		for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
			signal.throwIfAborted();
			hash.update(chunk.value);
			await handle.writeFile(chunk.value);
			received += chunk.value.byteLength;
			onBytes(received);
		}
	} finally {
		await handle.close();
		await reader.cancel();
	}
	return hash.digest('hex');
};
