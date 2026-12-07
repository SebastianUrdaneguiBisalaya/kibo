import type { MessageKey } from '@kibo/i18n';
import { CONVERT_CHOICES, type ConvertChoice } from '@kibo/image/contract';
import { PAGE_IMAGE_FORMATS, PAGE_IMAGE_RESOLUTIONS, type PageImageFormat, type PageImageResolution } from '@kibo/pdf/contract';
import { Button } from '@kibo/ui/components/button';
import { FieldError } from '@kibo/ui/components/field';
import { Input } from '@kibo/ui/components/input';
import { useEffect, useRef, useState } from 'react';
import { ChoiceField } from '../../shared/components/choice-field';
import { useStartTask } from '../../shared/hooks/use-start-task';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';
import { useFiles } from '../../shared/stores/files-store';
import { LibreOfficeCard } from '../libreoffice/libreoffice-card';
import { useLibreOffice } from '../libreoffice/libreoffice-store';
import { OutputFolderField } from './output-folder-field';
import { PasswordFields } from './password-fields';
import { QualityField } from './quality-field';
import { NEW_STAMP, StampFields } from './stamp-fields';
import { type OptionsTool, START_TASK } from './start-task';

const LABELS: Record<OptionsTool, MessageKey> = {
	compressImages: 'tools.compressImages',
	compressPdf: 'tools.compressPdf',
	convertImages: 'tools.convertImages',
	pdfToImages: 'tools.pdfToImages',
	powerpoint: 'tools.powerpoint',
	stamp: 'tools.stamp',
	protect: 'tools.protect',
	unlock: 'tools.unlock',
	word: 'tools.word',
};

const ACTIONS: Record<OptionsTool, MessageKey> = {
	compressImages: 'options.compress',
	compressPdf: 'options.compress',
	convertImages: 'options.apply',
	pdfToImages: 'options.export',
	powerpoint: 'options.convert',
	stamp: 'stamp.action',
	protect: 'password.protect',
	unlock: 'password.unlock',
	word: 'options.convert',
};

/** The options of the chosen tool and the button that starts it. Converting needs LibreOffice, offered here if missing. */
export const ToolOptions = ({ tool }: { tool: OptionsTool }) => {
	const files = useFiles(state => state.files);
	const office = useLibreOffice(state => state.status?.state);
	const loadOffice = useLibreOffice(state => state.load);
	const [quality, setQuality] = useState(75);
	const [format, setFormat] = useState<PageImageFormat>('jpg');
	const [resolution, setResolution] = useState<PageImageResolution>('medium');
	const [stamp, setStamp] = useState(NEW_STAMP);
	const [imageFormat, setImageFormat] = useState<ConvertChoice>('original');
	const [side, setSide] = useState('');
	const maxSide = side === '' ? null : Math.min(Number(side), 20_000);
	// With nothing to change, the result would only be a copy.
	const unchanged = (tool === 'convertImages' && imageFormat === 'original' && !maxSide) || (tool === 'stamp' && stamp.text.trim() === '' && stamp.numbers === 'none');
	const [password, setPassword] = useState('');
	const [repeated, setRepeated] = useState('');
	// A typo in a new password would lock the copy, so it is written twice.
	const passwordMissing = (tool === 'protect' || tool === 'unlock') && (password === '' || (tool === 'protect' && password !== repeated));
	const [outputDir, setOutputDir] = useState<string | null>(null);
	const { issue, start, starting } = useStartTask();
	const t = useTranslate();
	const translateIssue = useTranslateIssue();

	const converts = tool === 'word' || tool === 'powerpoint';
	const compresses = tool === 'compressImages' || tool === 'compressPdf';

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
		return start({ compresses, label: LABELS[tool], paths }, () => START_TASK[tool]({ format, imageFormat, maxSide: maxSide || null, outputDir, paths, password, quality, resolution, stamp }));
	};

	return (
		<section className='flex scroll-my-6 flex-col gap-4' ref={section}>
			{converts && office !== undefined && office !== 'installed' && <LibreOfficeCard />}
			{tool === 'convertImages' && (
				<div className='flex flex-col gap-3 text-xs'>
					<ChoiceField
						label={t('options.format')}
						onChange={setImageFormat}
						options={CONVERT_CHOICES.map(value => ({ label: value === 'original' ? t('options.format.original') : value, value }))}
						value={imageFormat}
					/>
					<label className='flex items-center justify-between gap-6'>
						<span>{t('options.maxSide')}</span>
						<Input
							className='w-40 text-right font-mono'
							inputMode='numeric'
							// Only digits reach the state, so the size is always a whole number.
							onChange={event => setSide(event.currentTarget.value.replace(/\D/g, ''))}
							placeholder={t('options.maxSideKeep')}
							value={side}
						/>
					</label>
				</div>
			)}
			{(tool === 'protect' || tool === 'unlock') && <PasswordFields onChange={setPassword} onRepeatedChange={tool === 'protect' ? setRepeated : null} repeated={repeated} value={password} />}
			{tool === 'stamp' && <StampFields onChange={setStamp} value={stamp} />}
			{tool === 'pdfToImages' && (
				<div className='flex flex-col gap-3 text-xs'>
					<ChoiceField label={t('options.format')} onChange={setFormat} options={PAGE_IMAGE_FORMATS.map(value => ({ label: value, value }))} value={format} />
					<ChoiceField
						label={t('options.resolution')}
						onChange={setResolution}
						options={PAGE_IMAGE_RESOLUTIONS.map(value => ({ label: t(`options.resolution.${value}`), value }))}
						value={resolution}
					/>
				</div>
			)}
			<div className='flex items-center justify-end gap-6'>
				{compresses && <QualityField onChange={setQuality} value={quality} />}
				<OutputFolderField onChange={setOutputDir} value={outputDir} />
				<Button disabled={starting || unchanged || passwordMissing || (converts && office !== 'installed')} onClick={() => void run()}>
					{t(ACTIONS[tool])}
				</Button>
			</div>
			{issue !== null && <FieldError>{translateIssue(issue)}</FieldError>}
		</section>
	);
};
