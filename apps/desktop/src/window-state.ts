import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { app, type BrowserWindow, type Rectangle, screen } from 'electron';
import { z } from 'zod';

const stateSchema = z.object({
	bounds: z.object({ height: z.number(), width: z.number(), x: z.number(), y: z.number() }).optional(),
	isMaximized: z.boolean(),
});

export type WindowState = z.output<typeof stateSchema>;

// Size the window restores to when un-maximized on the first launch.
const DEFAULT_SIZE = { height: 800, width: 1280 };

const stateFile = (): string => path.join(app.getPath('userData'), 'window-state.json');

// The saved position may belong to a monitor that is no longer connected; only reuse it when it still overlaps a
// display, otherwise let the OS place it.
const isVisible = (bounds: Rectangle): boolean =>
	screen
		.getAllDisplays()
		.some(({ workArea }) => bounds.x < workArea.x + workArea.width && bounds.x + bounds.width > workArea.x && bounds.y < workArea.y + workArea.height && bounds.y + bounds.height > workArea.y);

/** The state saved on the last close. With none (first launch) or an unreadable file, the window opens maximized. */
export const loadWindowState = (): WindowState => {
	try {
		const saved = stateSchema.parse(JSON.parse(readFileSync(stateFile(), 'utf8')));
		return { bounds: saved.bounds !== undefined && isVisible(saved.bounds) ? saved.bounds : undefined, isMaximized: saved.isMaximized };
	} catch {
		return { isMaximized: true };
	}
};

/** The size and position to create the window with. */
export const windowOptions = (state: WindowState): Rectangle | typeof DEFAULT_SIZE => state.bounds ?? DEFAULT_SIZE;

/** Saves, on close, the size and position the window had before being maximized, so the next launch restores them. */
export const trackWindowState = (window: BrowserWindow): void => {
	window.on('close', () => {
		const state: WindowState = { bounds: window.getNormalBounds(), isMaximized: window.isMaximized() || window.isFullScreen() };
		try {
			writeFileSync(stateFile(), JSON.stringify(state));
		} catch (error) {
			console.error('Failed to save window state', error);
		}
	});
};
