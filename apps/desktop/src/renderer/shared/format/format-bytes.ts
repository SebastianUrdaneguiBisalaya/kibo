const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;

/** A file size in the largest unit that fits, written the way `locale` does (`1.5 MB`). */
export const formatBytes = (bytes: number, locale: string): string => {
	const index = Math.min(Math.max(Math.floor(Math.log10(bytes || 1) / 3), 0), UNITS.length - 1);
	return new Intl.NumberFormat(locale, { maximumFractionDigits: 1, style: 'unit', unit: UNITS[index] }).format(bytes / 1000 ** index);
};
