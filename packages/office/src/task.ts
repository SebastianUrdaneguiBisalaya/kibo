import { type Issue, parseWith } from '@kibo/core';
import { describeOutput, outputPath } from '@kibo/files';
import type { OutputFile, TaskHandler } from '@kibo/tasks';
import { convertToPdfTaskInputSchema } from './contract';
import { convertOfficeToPdf, type RunOffice } from './convert';

/**
 * Makes the task handler; `run` replaces how LibreOffice is started, for tests.
 *
 * The handler converts several Word documents and PowerPoint presentations to PDF, one at a time, saving each next to its original (or in the chosen folder)
 * with the same name. Never overwrites a file. A document that fails is reported and the rest keep going; the task
 * fails only when nothing was saved.
 */
export const createConvertToPdfTask =
	(run?: RunOffice): TaskHandler =>
	async (rawInput, report) => {
		const parsed = parseWith(convertToPdfTaskInputSchema, rawInput);
		if (!parsed.ok) return parsed;
		const { binary, outputDir, paths, tempDir } = parsed.value;

		const outputs: OutputFile[] = [];
		const issues: Issue[] = [];
		for (const input of paths) {
			report({ file: input, state: 'working', step: null });
			const output = await outputPath({ extension: '.pdf', input, outputDir: outputDir ?? undefined, suffix: '' });
			const result = await convertOfficeToPdf({ binary, input, output, run, tempDir });
			if (result.ok) outputs.push(await describeOutput([input], result.value.output));
			else issues.push(...result.error.issues);
			report({ file: input, state: result.ok ? 'done' : 'failed', step: null });
		}

		if (outputs.length === 0) return { error: { code: 'internal', issues }, ok: false };
		return { ok: true, value: { issues, outputs } };
	};

export const convertToPdfTask: TaskHandler = createConvertToPdfTask();
