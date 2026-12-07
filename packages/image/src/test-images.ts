import path from 'node:path';
import sharp from 'sharp';

const WIDTH = 800;
const HEIGHT = 600;

/** A noisy picture that compresses well at a lower quality, saved in the format of `file`'s extension. */
export const writeTestImage = async (file: string, quality = 100): Promise<string> => {
	const pixels = Buffer.alloc(WIDTH * HEIGHT * 3);
	for (let index = 0; index < pixels.length; index++) pixels[index] = (Math.sin(index / 700) * 60 + 128 + ((index * 7919) % 40)) & 255;
	const image = sharp(pixels, { raw: { channels: 3, height: HEIGHT, width: WIDTH } });
	const extension = path.extname(file).toLowerCase();
	if (extension === '.png') await image.png().toFile(file);
	else if (extension === '.webp') await image.webp({ quality }).toFile(file);
	else if (extension === '.avif') await image.avif({ quality }).toFile(file);
	else await image.jpeg({ quality }).toFile(file);
	return file;
};

/** An animated GIF of `frames` different pictures, stacked as pages. */
export const writeAnimatedGif = async (file: string, frames = 3): Promise<string> => {
	const frameHeight = 150;
	const frameWidth = 200;
	const pixels = Buffer.alloc(frameWidth * frameHeight * 3 * frames);
	let seed = 12345;
	for (let index = 0; index < pixels.length; index++) {
		seed = (seed * 1103515245 + 12345) % 2147483648;
		pixels[index] = (seed >> 16) & 255;
	}
	await sharp(pixels, { raw: { channels: 3, height: frameHeight * frames, pageHeight: frameHeight, width: frameWidth } })
		.gif({ delay: Array.from({ length: frames }, () => 100), loop: 0 })
		.toFile(file);
	return file;
};
