// Bun copies imported images next to the bundle and gives their URL.
declare module '*.png' {
	const url: string;
	export default url;
}
