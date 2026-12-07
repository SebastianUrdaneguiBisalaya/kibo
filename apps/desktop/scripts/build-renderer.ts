// `bun run build:renderer [--watch]`: bundles the React + Tailwind renderer into dist/renderer, which the main process
// serves from `app://kibo`. No dev server: in development the same files are built again on every change.
import { watch } from 'node:fs';
import path from 'node:path';
import tailwind from 'bun-plugin-tailwind';

const desktop = path.join(import.meta.dir, '..');
const outdir = path.join(desktop, 'dist', 'renderer');
const watched = [path.join(desktop, 'src', 'renderer'), path.join(desktop, '..', '..', 'packages', 'ui', 'src')];
const development = process.argv.includes('--watch');

const build = async (): Promise<boolean> => {
	const result = await Bun.build({
		define: { 'process.env.NODE_ENV': JSON.stringify(development ? 'development' : 'production') },
		entrypoints: [path.join(desktop, 'src', 'renderer', 'index.html')],
		minify: !development,
		outdir,
		plugins: [tailwind],
		sourcemap: development ? 'linked' : 'none',
		target: 'browser',
	});
	for (const log of result.logs) console.error(log);
	console.log(result.success ? `Renderer built in ${path.relative(desktop, outdir)}` : 'Renderer build failed');
	return result.success;
};

const built = await build();

if (process.argv.includes('--watch')) {
	let timer: ReturnType<typeof setTimeout> | undefined;
	for (const directory of watched) {
		watch(directory, { recursive: true }, () => {
			clearTimeout(timer);
			timer = setTimeout(() => void build(), 100);
		});
	}
} else if (!built) {
	process.exit(1);
}
