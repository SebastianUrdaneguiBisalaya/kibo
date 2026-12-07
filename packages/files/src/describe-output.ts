import { stat } from 'node:fs/promises';

/** A file a task created, with the sizes needed to compare it with what it was made from. */
export type DescribedOutput = {
	/** Total size of `inputs`. */
	inputBytes: number;
	/** The files it was made from: one, or several when merging. */
	inputs: string[];
	outputBytes: number;
	path: string;
};

/** Reads the sizes of an output and of the files it was made from; both must exist. */
export const describeOutput = async (inputs: string[], path: string): Promise<DescribedOutput> => {
	const sizes = await Promise.all(inputs.map(async input => (await stat(input)).size));
	return { inputBytes: sizes.reduce((total, size) => total + size, 0), inputs, outputBytes: (await stat(path)).size, path };
};
