import type { MessageKey } from '@kibo/i18n';
import { Button } from '@kibo/ui/components/button';
import { FieldError } from '@kibo/ui/components/field';
import { useEffect, useState } from 'react';
import { useStartTask } from '../../shared/hooks/use-start-task';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';
import { useFiles } from '../../shared/stores/files-store';
import { LibreOfficeDownload } from '../libreoffice/libreoffice-download';
import { useLibreOffice } from '../libreoffice/libreoffice-store';
import { OutputFolderField } from './output-folder-field';
import { QualityField } from './quality-field';
import { type OptionsTool, START_TASK } from './start-task';

const ACTIONS: Record<OptionsTool, MessageKey> = {
	compressImages: 'options.compress',
	compressPdf: 'options.compress',
	powerpoint: 'options.convert',
	word: 'options.convert',
};

/** The options of the chosen tool and the button that starts it. Converting needs LibreOffice, offered here if missing. */
export const ToolOptions = ({ onStarted, tool }: { onStarted: () => void; tool: OptionsTool }) => {
	const files = useFiles(state => state.files);
	const office = useLibreOffice(state => state.status?.state);
	const loadOffice = useLibreOffice(state => state.load);
	const [quality, setQuality] = useState(75);
	const [outputDir, setOutputDir] = useState<string | null>(null);
	const { issue, start, starting } = useStartTask(onStarted);
	const t = useTranslate();
	const translateIssue = useTranslateIssue();

	const converts = tool === 'word' || tool === 'powerpoint';
	const compresses = !converts;

	useEffect(() => {
		if (converts) void loadOffice();
	}, [converts, loadOffice]);

	return (
		<section className='flex flex-col gap-4'>
			{converts && office !== undefined && office !== 'installed' && <LibreOfficeDownload />}
			<div className='flex items-center justify-end gap-6'>
				{compresses && <QualityField onChange={setQuality} value={quality} />}
				<OutputFolderField onChange={setOutputDir} value={outputDir} />
				<Button disabled={starting || (converts && office !== 'installed')} onClick={() => void start(() => START_TASK[tool]({ outputDir, paths: files.map(file => file.path), quality }))}>
					{t(ACTIONS[tool])}
				</Button>
			</div>
			{issue !== null && <FieldError>{translateIssue(issue)}</FieldError>}
		</section>
	);
};
