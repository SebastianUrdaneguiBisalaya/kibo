/**
 * Content-Security-Policy of the renderer. The renderer is bundled with no inline scripts, so the same policy serves
 * development and the packaged app: scripts only from the app's own origin, nothing from the network, no frames,
 * plugins, forms or `<base>`.
 */

/** Sent with every response of the app protocol under this name. */
export const CSP_HEADER = 'Content-Security-Policy';

type Directives = Record<string, readonly string[]>;

const DIRECTIVES: Directives = {
	'default-src': ["'self'"],
	'script-src': ["'self'"],
	// React and the UI components set inline styles.
	'style-src': ["'self'", "'unsafe-inline'"],
	// `blob:` and `data:` are previews of the user's files.
	'img-src': ["'self'", 'blob:', 'data:'],
	// The bundler inlines the fonts as data URIs.
	'font-src': ["'self'", 'data:'],
	'connect-src': ["'self'"],
	'media-src': ["'self'", 'blob:'],
	'worker-src': ["'none'"],
	'frame-src': ["'none'"],
	'object-src': ["'none'"],
	'manifest-src': ["'none'"],
	'base-uri': ["'none'"],
	'form-action': ["'none'"],
	'frame-ancestors': ["'none'"],
};

/** The policy as the header value. */
export const contentSecurityPolicy = Object.entries(DIRECTIVES)
	.map(([name, sources]) => [name, ...sources].join(' '))
	.join('; ');
