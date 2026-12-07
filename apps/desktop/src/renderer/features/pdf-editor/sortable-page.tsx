import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Input } from '@kibo/ui/components/input';
import type { ReactNode } from 'react';
import { PageThumbnail } from './page-thumbnail';

type SortablePageProps = {
	/** Buttons that act on this page. */
	controls?: ReactNode;
	id: string;
	/** Shown under the picture. */
	label: string;
	/** Names the position field. */
	positionLabel: string;
	rotate?: number;
	selected?: boolean;
	onMove: (position: number) => void;
	page: number;
	path: string;
	/** Where it is in the result, from 1. */
	position: number;
	total: number;
};

/** A page that can be dragged to its place, or sent there by typing the position. */
export const SortablePage = ({ controls, id, label, onMove, page, path, position, positionLabel, rotate, selected, total }: SortablePageProps) => {
	const { attributes, isDragging, listeners, setNodeRef, transform, transition } = useSortable({ id });

	const move = (value: string) => {
		const wanted = Number.parseInt(value, 10);
		if (Number.isInteger(wanted)) onMove(Math.min(Math.max(wanted, 1), total));
	};

	return (
		// While dragged it only marks where the page would land.
		<li
			className={`flex flex-col gap-2 border p-2 ${selected ? 'border-foreground bg-muted' : ''} ${isDragging ? 'opacity-30' : ''}`}
			ref={setNodeRef}
			style={{ transform: CSS.Translate.toString(transform), transition }}
		>
			<div className='cursor-grab touch-none active:cursor-grabbing' {...attributes} {...listeners}>
				<PageThumbnail page={page} path={path} rotate={rotate} />
			</div>
			<span className='truncate text-xs text-muted-foreground' title={label}>
				{label}
			</span>
			{controls}
			<Input
				aria-label={positionLabel}
				className='h-8 text-center font-mono'
				defaultValue={position}
				inputMode='numeric'
				// A new key shows the new position after a drag or another page's move.
				key={position}
				onBlur={event => move(event.currentTarget.value)}
				onKeyDown={event => event.key === 'Enter' && move(event.currentTarget.value)}
			/>
		</li>
	);
};
