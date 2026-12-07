import type { Result } from '@kibo/core';
import type { PageImageFormat, PageImageResolution } from '@kibo/pdf/contract';

/** The tools that start from the home, with a few options and an output folder. */
export type OptionsTool = 'word' | 'powerpoint' | 'compressImages' | 'compressPdf' | 'pdfToImages';

type TaskOptions = { format: PageImageFormat; outputDir: string | null; paths: string[]; quality: number; resolution: PageImageResolution };

type Started = Promise<Result<{ taskId: string }>>;

const convert = ({ outputDir, paths }: TaskOptions): Started => window.desktop.office.convert({ outputDir, paths });

/** How each tool starts its task. */
export const START_TASK: Record<OptionsTool, (options: TaskOptions) => Started> = {
	compressImages: options => window.desktop.image.compress(options),
	compressPdf: options => window.desktop.pdf.compress(options),
	pdfToImages: ({ format, outputDir, paths, resolution }) => window.desktop.pdf.toImages({ format, outputDir, paths, resolution }),
	powerpoint: convert,
	word: convert,
};
