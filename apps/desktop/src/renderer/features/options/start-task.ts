import type { Result } from '@kibo/core';
import type { ConvertChoice } from '@kibo/image/contract';
import type { PageImageFormat, PageImageResolution } from '@kibo/pdf/contract';
import type { Stamp } from './stamp-fields';

/** The tools that start from the home, with a few options and an output folder. */
export type OptionsTool = 'word' | 'powerpoint' | 'compressImages' | 'convertImages' | 'compressPdf' | 'pdfToImages' | 'stamp';

type TaskOptions = {
	stamp: Stamp;
	imageFormat: ConvertChoice;
	maxSide: number | null;
	format: PageImageFormat;
	outputDir: string | null;
	paths: string[];
	quality: number;
	resolution: PageImageResolution;
};

type Started = Promise<Result<{ taskId: string }>>;

const convert = ({ outputDir, paths }: TaskOptions): Started => window.desktop.office.convert({ outputDir, paths });

/** How each tool starts its task. */
export const START_TASK: Record<OptionsTool, (options: TaskOptions) => Started> = {
	compressImages: options => window.desktop.image.compress(options),
	convertImages: ({ imageFormat, maxSide, outputDir, paths }) => window.desktop.image.convert({ format: imageFormat, maxSide, outputDir, paths }),
	compressPdf: options => window.desktop.pdf.compress(options),
	pdfToImages: ({ format, outputDir, paths, resolution }) => window.desktop.pdf.toImages({ format, outputDir, paths, resolution }),
	powerpoint: convert,
	stamp: ({ outputDir, paths, stamp }) =>
		window.desktop.pdf.stamp({
			numbers: stamp.numbers === 'none' ? null : stamp.numbers,
			outputDir,
			paths,
			watermark: stamp.text.trim() === '' ? null : { opacity: Number(stamp.opacity), position: stamp.position, text: stamp.text },
		}),
	word: convert,
};
