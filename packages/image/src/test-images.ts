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
	else await image.jpeg({ quality }).toFile(file);
	return file;
};
