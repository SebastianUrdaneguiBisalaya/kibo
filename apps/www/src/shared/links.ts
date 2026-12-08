export const AUTHOR_URL = 'https://sebastianurdanegui.com';
export const REPOSITORY_URL = 'https://github.com/SebastianUrdaneguiBisalaya/kibo';
/** GitHub sends this to the newest published release. */
const LATEST_DOWNLOAD_URL = `${REPOSITORY_URL}/releases/latest/download`;

/** The installers of the newest release. Their names carry no version (`build.artifactName` in `apps/desktop`). */
export const DOWNLOAD_URLS = {
	macArm: `${LATEST_DOWNLOAD_URL}/Kibo-mac-arm64.dmg`,
	macIntel: `${LATEST_DOWNLOAD_URL}/Kibo-mac-x64.dmg`,
	windows: `${LATEST_DOWNLOAD_URL}/Kibo-win-x64.exe`,
};
