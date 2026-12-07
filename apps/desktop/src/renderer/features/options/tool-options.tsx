import type { MessageKey } from '@kibo/i18n';
import { Button } from '@kibo/ui/components/button';
import { FieldError } from '@kibo/ui/components/field';
import { useEffect, useRef, useState } from 'react';
import { useStartTask } from '../../shared/hooks/use-start-task';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';
import { useFiles } from '../../shared/stores/files-store';
import { LibreOfficeCard } from '../libreoffice/libreoffice-card';
import { useLibreOffice } from '../libreoffice/libreoffice-store';
import { OutputFolderField } from './output-folder-field';
import { QualityField } from './quality-field';
import { type OptionsTool, START_TASK } from './start-task';

const LABELS: Record<OptionsTool, MessageKey> = {
	compressImages: 'tools.compressImages',
	compressPdf: 'tools.compressPdf',
	powerpoint: 'tools.powerpoint',
	word: 'tools.word',
};

const ACTIONS: Record<OptionsTool, MessageKey> = {
	compressImages: 'options.compress',
	compressPdf: 'options.compress',
	powerpoint: 'options.convert',
	word: 'options.convert',
};

/** The options of the chosen tool and the button that starts it. Converting needs LibreOffice, offered here if missing. */
export const ToolOptions = ({ tool }: { tool: OptionsTool }) => {
	const files = useFiles(state => state.files);
	const office = useLibreOffice(state => state.status?.state);
	const loadOffice = useLibreOffice(state => state.load);
	const [quality, setQuality] = useState(75);
	const [outputDir, setOutputDir] = useState<string | null>(null);
	const { issue, start, starting } = useStartTask();
	const t = useTranslate();
	const translateIssue = useTranslateIssue();

	const converts = tool === 'word' || tool === 'powerpoint';
	const compresses = !converts;

	useEffect(() => {
		if (converts) void loadOffice();
	}, [converts, loadOffice]);

	// A tool chosen further down brings its options into view.
	const section = useRef<HTMLElement>(null);
	useEffect(() => {
		// In braces: it returns a promise, which React would take for the cleanup and crash on.
		section.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
	}, []);

	const run = () => {
		const paths = files.map(file => file.path);
		return start({ compresses, label: LABELS[tool], paths }, () => START_TASK[tool]({ outputDir, paths, quality }));
	};

	return (
		<section className='flex scroll-my-6 flex-col gap-4' ref={section}>
			{converts && office !== undefined && office !== 'installed' && <LibreOfficeCard />}
			<div className='flex items-center justify-end gap-6'>
				{compresses && <QualityField onChange={setQuality} value={quality} />}
				<OutputFolderField onChange={setOutputDir} value={outputDir} />
				<Button disabled={starting || (converts && office !== 'installed')} onClick={() => void run()}>
					{t(ACTIONS[tool])}
				</Button>
			</div>
			{issue !== null && <FieldError>{translateIssue(issue)}</FieldError>}
		</section>
	);
};
