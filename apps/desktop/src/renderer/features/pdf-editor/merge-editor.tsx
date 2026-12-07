import { closestCenter, DndContext, type DragEndEvent, DragOverlay, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useState } from 'react';
import { useStartTask } from '../../shared/hooks/use-start-task';
import { useTranslate } from '../../shared/hooks/use-translate';
import type { PickedFile } from '../../shared/stores/files-store';
import { EditorLayout } from './editor-layout';
import { PageThumbnail } from './page-thumbnail';
import { SortablePage } from './sortable-page';
import { thumbnailKey } from './thumbnails-store';

/** Every page of every file, to be put in the order of the merged PDF. */
export const MergeEditor = ({ files, onBack, onStarted }: { files: PickedFile[]; onBack: () => void; onStarted: () => void }) => {
	const [pages, setPages] = useState(() =>
		files.flatMap(file => Array.from({ length: file.pages ?? 0 }, (_, index) => ({ id: thumbnailKey(file.path, index + 1), name: file.name, page: index + 1, path: file.path })))
	);
	const [outputDir, setOutputDir] = useState<string | null>(null);
	const [draggedId, setDraggedId] = useState<string | number | null>(null);
	const dragged = pages.find(page => page.id === draggedId);
	const { issue, start, starting } = useStartTask(onStarted);
	const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
	const t = useTranslate();
	const unreadable = files.find(file => file.pages === null);

	const move = (from: number, to: number) => setPages(current => arrayMove(current, from, to));

	const onDragEnd = ({ active, over }: DragEndEvent) => {
		setDraggedId(null);
		if (over === null || active.id === over.id) return;
		move(
			pages.findIndex(page => page.id === active.id),
			pages.findIndex(page => page.id === over.id)
		);
	};

	return (
		<EditorLayout
			action={{
				disabled: starting || unreadable !== undefined || pages.length === 0,
				label: t('merge.action', { count: pages.length }),
				run: () =>
					void start({ compresses: false, label: 'tools.merge', paths: files.map(file => file.path) }, () =>
						window.desktop.pdf.merge({ outputDir, pages: pages.map(({ page, path }) => ({ page, path })) })
					),
			}}
			folder={{ onChange: setOutputDir, value: outputDir }}
			hint={t('merge.hint')}
			issue={unreadable === undefined ? issue : { detail: 'Cannot count its pages', field: unreadable.path, key: 'pdf.invalidFile', params: {} }}
			onBack={onBack}
			title={t('tools.merge')}
		>
			<DndContext collisionDetection={closestCenter} onDragCancel={() => setDraggedId(null)} onDragEnd={onDragEnd} onDragStart={({ active }) => setDraggedId(active.id)} sensors={sensors}>
				<SortableContext items={pages.map(page => page.id)} strategy={rectSortingStrategy}>
					<ol className='grid max-h-[55vh] grid-cols-5 gap-3 overflow-y-auto'>
						{pages.map((page, index) => (
							<SortablePage {...page} key={page.id} onMove={position => move(index, position - 1)} position={index + 1} total={pages.length} />
						))}
					</ol>
				</SortableContext>
				{/* The page being dragged floats over the window: moving the one in the grid would grow it and flash its scrollbars. */}
				<DragOverlay>
					{dragged !== undefined && (
						<div className='cursor-grabbing border bg-card p-2 shadow-lg'>
							<PageThumbnail page={dragged.page} path={dragged.path} />
						</div>
					)}
				</DragOverlay>
			</DndContext>
		</EditorLayout>
	);
};
