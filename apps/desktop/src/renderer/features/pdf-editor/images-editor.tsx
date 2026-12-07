import { arrayMove } from '@dnd-kit/sortable';
import { useState } from 'react';
import { useStartTask } from '../../shared/hooks/use-start-task';
import { useTranslate } from '../../shared/hooks/use-translate';
import type { PickedFile } from '../../shared/stores/files-store';
import { EditorLayout } from './editor-layout';
import { SortableGrid } from './sortable-grid';

/** The images, to be put in the order of the pages of the PDF. */
export const ImagesEditor = ({ files, onBack, onStarted }: { files: PickedFile[]; onBack: () => void; onStarted: () => void }) => {
	const [images, setImages] = useState(() => files.map(({ name, path }) => ({ name, path })));
	const [outputDir, setOutputDir] = useState<string | null>(null);
	const { issue, start, starting } = useStartTask(onStarted);
	const t = useTranslate();
	const paths = images.map(image => image.path);

	return (
		<EditorLayout
			action={{
				disabled: starting || images.length === 0,
				label: t('images.action'),
				run: () => void start({ compresses: false, label: 'tools.imagesToPdf', paths }, () => window.desktop.pdf.fromImages({ outputDir, paths })),
			}}
			folder={{ onChange: setOutputDir, value: outputDir }}
			hint={t('images.hint')}
			issue={issue}
			onBack={onBack}
			title={t('tools.imagesToPdf')}
		>
			{/* A picture is the only page of its file. */}
			<SortableGrid
				items={images.map(({ name, path }) => ({ id: path, label: name, page: 1, path, positionLabel: t('images.position', { name }) }))}
				onMove={(from, to) => setImages(current => arrayMove(current, from, to))}
			/>
		</EditorLayout>
	);
};
