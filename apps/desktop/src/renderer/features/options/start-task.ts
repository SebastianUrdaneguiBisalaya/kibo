import type { Result } from '@kibo/core';

/** The tools whose options are a quality and an output folder, or just the folder. */
export type OptionsTool = 'word' | 'powerpoint' | 'compressImages' | 'compressPdf';

type TaskOptions = { outputDir: string | null; paths: string[]; quality: number };

type Started = Promise<Result<{ taskId: string }>>;

const convert = ({ outputDir, paths }: TaskOptions): Started => window.desktop.office.convert({ outputDir, paths });

/** How each tool starts its task. */
export const START_TASK: Record<OptionsTool, (options: TaskOptions) => Started> = {
	compressImages: options => window.desktop.image.compress(options),
	compressPdf: options => window.desktop.pdf.compress(options),
	powerpoint: convert,
	word: convert,
};
