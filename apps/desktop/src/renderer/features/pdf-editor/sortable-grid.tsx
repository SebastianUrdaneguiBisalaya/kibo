import { closestCenter, DndContext, type DragEndEvent, DragOverlay, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { rectSortingStrategy, SortableContext, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { type ReactNode, useState } from 'react';
import { PageThumbnail } from './page-thumbnail';
import { SortablePage } from './sortable-page';

export type SortableItem = {
	controls?: ReactNode;
	id: string;
	label: string;
	page: number;
	path: string;
	positionLabel: string;
	rotate?: number;
	selected?: boolean;
};

type SortableGridProps = {
	items: SortableItem[];
	/** Moves the item at `from` to `to`. */
	onMove: (from: number, to: number) => void;
};

/** Pages (or images) to be put in order by dragging them or typing their position. */
export const SortableGrid = ({ items, onMove }: SortableGridProps) => {
	const [draggedId, setDraggedId] = useState<string | number | null>(null);
	const dragged = items.find(item => item.id === draggedId);
	const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

	const onDragEnd = ({ active, over }: DragEndEvent) => {
		setDraggedId(null);
		if (over === null || active.id === over.id) return;
		onMove(
			items.findIndex(item => item.id === active.id),
			items.findIndex(item => item.id === over.id)
		);
	};

	return (
		<DndContext collisionDetection={closestCenter} onDragCancel={() => setDraggedId(null)} onDragEnd={onDragEnd} onDragStart={({ active }) => setDraggedId(active.id)} sensors={sensors}>
			<SortableContext items={items.map(item => item.id)} strategy={rectSortingStrategy}>
				<ol className='grid max-h-[55vh] grid-cols-5 gap-3 overflow-y-auto'>
					{items.map((item, index) => (
						<SortablePage {...item} key={item.id} onMove={position => onMove(index, position - 1)} position={index + 1} total={items.length} />
					))}
				</ol>
			</SortableContext>
			{/* The one being dragged floats over the window: moving it in the grid would grow it and flash its scrollbars. */}
			<DragOverlay>
				{dragged !== undefined && (
					<div className='cursor-grabbing border bg-card p-2 shadow-lg'>
						<PageThumbnail page={dragged.page} path={dragged.path} rotate={dragged.rotate} />
					</div>
				)}
			</DragOverlay>
		</DndContext>
	);
};
