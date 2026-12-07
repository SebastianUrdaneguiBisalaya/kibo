/**
 * True when `url` belongs to `origin` (`scheme://host`). Compares scheme and host: `URL.origin` is the string `null`
 * for a custom scheme such as `app://`, so it cannot be used.
 */
export const isFromOrigin = (url: string, origin: string): boolean => {
	try {
		const actual = new URL(url);
		const expected = new URL(origin);
		return actual.protocol === expected.protocol && actual.host === expected.host;
	} catch {
		return false;
	}
};
