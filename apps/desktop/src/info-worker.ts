// Entry of the `utilityProcess` that reads information about files (bundled to dist/info-worker.js), so parsing a large
// PDF never freezes the window. It answers one request: a list of paths.
import { describeFiles } from '@kibo/files';
import { countPdfPages } from '@kibo/pdf';
import { z } from 'zod';

const port = process.parentPort;

port.once('message', async ({ data }) => {
	port.postMessage(await describeFiles(z.array(z.string()).parse(data), countPdfPages));
});
