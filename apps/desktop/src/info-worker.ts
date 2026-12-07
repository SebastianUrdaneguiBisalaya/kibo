// Entry of the `utilityProcess` that reads information about files and draws their thumbnails (bundled to
// dist/info-worker.js), so a large PDF never freezes the window. It answers one request.
import { ok, type Result } from '@kibo/core';
import { describeFiles } from '@kibo/files';
import { THUMBNAIL_SIZE, type Thumbnail, thumbnailsInputSchema } from '@kibo/files/contract';
import { imageThumbnail } from '@kibo/image';
import { countPdfPages } from '@kibo/pdf';
import { pdfThumbnails } from '@kibo/pdf/thumbnails';
import { z } from 'zod';

const requestSchema = z.discriminatedUnion('type', [z.object({ paths: z.array(z.string()), type: z.literal('info') }), thumbnailsInputSchema.extend({ type: z.literal('thumbnails') })]);
export type InfoRequest = z.input<typeof requestSchema>;

const thumbnails = async (path: string, pages: number[]): Promise<Result<Thumbnail[]>> => {
	if (path.toLowerCase().endsWith('.pdf')) return pdfThumbnails(path, pages, THUMBNAIL_SIZE);
	const image = await imageThumbnail(path, THUMBNAIL_SIZE);
	return image.ok ? ok([{ dataUrl: image.value, page: 1 }]) : image;
};

const port = process.parentPort;

port.once('message', async ({ data }) => {
	const request = requestSchema.parse(data);
	port.postMessage(request.type === 'info' ? await describeFiles(request.paths, countPdfPages) : await thumbnails(request.path, request.pages));
});
