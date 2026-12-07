import { Spinner } from '@kibo/ui/components/spinner';
import { useEffect, useRef } from 'react';
import { thumbnailKey, useThumbnails } from './thumbnails-store';

/** The picture of one PDF page, drawn when it scrolls into view. */
export const PageThumbnail = ({ page, path, rotate = 0 }: { page: number; path: string; rotate?: number }) => {
	const preview = useThumbnails(state => state.previews[thumbnailKey(path, page)]);
	const request = useThumbnails(state => state.request);
	const frame = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const element = frame.current;
		if (element === null || preview !== undefined) return;
		const observer = new IntersectionObserver(entries => entries.some(entry => entry.isIntersecting) && request(path, page));
		observer.observe(element);
		return () => observer.disconnect();
	}, [page, path, preview, request]);

	return (
		<div className='flex aspect-[3/4] w-full items-center justify-center bg-muted' ref={frame}>
			{preview === undefined ? (
				<Spinner />
			) : (
				<img
					alt=''
					className='max-h-full max-w-full border'
					draggable={false}
					src={preview}
					// Turned sideways it must fit the width of a box taller than wide.
					style={{ transform: `rotate(${rotate}deg) scale(${rotate % 180 === 0 ? 1 : 0.75})` }}
				/>
			)}
		</div>
	);
};
