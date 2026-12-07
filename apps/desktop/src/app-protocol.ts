import { stat } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { type CustomScheme, net, protocol } from 'electron';
import { CSP_HEADER, contentSecurityPolicy } from './csp.js';

// The renderer bundle (dist/renderer) is served from app://kibo/ instead of file://, so absolute paths, fetch and
// storage behave like on a regular origin, in development and in the packaged app alike.
const APP_SCHEME = 'app';
const APP_HOST = 'kibo';
export const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;

/** Registered as privileged before the app's `ready` event. */
export const appScheme: CustomScheme = {
	scheme: APP_SCHEME,
	privileges: { codeCache: true, secure: true, standard: true, supportFetchAPI: true },
};

/** True only for the app's own origin; the only senders IPC handlers trust. */
export const isTrustedUrl = (url: string): boolean => {
	try {
		return new URL(url).origin === APP_ORIGIN;
	} catch {
		return false;
	}
};

const isFile = async (filePath: string): Promise<boolean> => {
	try {
		return (await stat(filePath)).isFile();
	} catch {
		return false;
	}
};

// Custom-protocol responses never pass through `session.webRequest`, so the policy is set here, on every response.
const withPolicy = (response: Response): Response => {
	const headers = new Headers(response.headers);
	headers.set(CSP_HEADER, contentSecurityPolicy);
	return new Response(response.body, { headers, status: response.status, statusText: response.statusText });
};

/** Serves `root` from the app origin. Must run after the app's `ready` event. */
export const handleAppProtocol = (root: string): void => {
	const rendererRoot = path.resolve(root);

	const serve = async (request: Request): Promise<Response> => {
		const { host, pathname } = new URL(request.url);
		if (host !== APP_HOST) return new Response('Not found', { status: 404 });

		let relativePath: string;
		try {
			relativePath = decodeURIComponent(pathname);
		} catch {
			return new Response('Bad request', { status: 400 });
		}

		// path.join normalizes `..`; anything that ends up outside the renderer folder is refused.
		const target = path.join(rendererRoot, relativePath);
		if (target !== rendererRoot && !target.startsWith(`${rendererRoot}${path.sep}`)) return new Response('Forbidden', { status: 403 });

		// A path without an extension is a route of the single page app: answer with its entry point.
		const file = path.extname(target) === '' ? path.join(rendererRoot, 'index.html') : target;
		if (await isFile(file)) return net.fetch(pathToFileURL(file).toString());
		return new Response('Not found', { status: 404 });
	};

	protocol.handle(APP_SCHEME, async request => withPolicy(await serve(request)));
};
