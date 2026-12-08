import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
	// The language lives in the URL; `/` picks it from the browser's preference.
	redirects: async () => [
		{ source: '/', has: [{ type: 'header', key: 'accept-language', value: 'es.*' }], destination: '/es', permanent: false },
		{ source: '/', destination: '/en', permanent: false },
	],
	turbopack: {
		rules: {
			'*.css': {
				loaders: ['@tailwindcss/turbopack'],
				as: '*.css',
			},
		},
	},
};

export default nextConfig;
