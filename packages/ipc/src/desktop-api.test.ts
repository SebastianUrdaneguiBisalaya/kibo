import { describe, expect, test } from 'bun:test';
import type { JsonValue } from '@kibo/core';
import { createDesktopApi } from './desktop-api';

describe('files.drop', () => {
	test('sends only the paths read from real files', async () => {
		const sent: [string, JsonValue][] = [];
		const api = createDesktopApi({
			invoke: (channel, payload) => {
				sent.push([channel, payload]);
				return Promise.resolve({ ok: true, value: { paths: ['/in/a.pdf'] } });
			},
			// A `File` made by a script has no path on disk.
			pathForFile: file => (file.name === 'a.pdf' ? '/in/a.pdf' : ''),
			subscribe: () => () => undefined,
		});

		const result = await api.files.drop([new File([], 'a.pdf'), new File([], 'made-by-script.pdf')]);

		expect(sent).toEqual([['files:allow-dropped', { paths: ['/in/a.pdf'] }]]);
		expect(result.ok && result.value.paths).toEqual(['/in/a.pdf']);
	});
});
