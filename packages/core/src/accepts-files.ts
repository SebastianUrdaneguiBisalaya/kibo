/** Which files something works with. */
export type FileRule = {
	/** Lowercase, with the dot. */
	extensions: readonly string[];
	maximum?: number;
	minimum?: number;
};

const extensionOf = (path: string): string => /\.[^./\\]+$/.exec(path)?.[0].toLowerCase() ?? '';

/** True when every path has one of the extensions and there are between `minimum` (default 1) and `maximum` of them. */
export const acceptsFiles = ({ extensions, maximum = Number.POSITIVE_INFINITY, minimum = 1 }: FileRule, paths: string[]): boolean =>
	paths.length >= minimum && paths.length <= maximum && paths.every(path => extensions.includes(extensionOf(path)));
