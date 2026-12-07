import { Button } from '@kibo/ui/components/button';
import { FieldError } from '@kibo/ui/components/field';
import { Progress } from '@kibo/ui/components/progress';
import { Spinner } from '@kibo/ui/components/spinner';
import { formatBytes } from '../../shared/format/format-bytes';
import { useLocale } from '../../shared/hooks/use-locale';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';
import { useLibreOffice } from './libreoffice-store';

/** Offers the LibreOffice download, and follows it while it runs. */
export const LibreOfficeDownload = () => {
	const { cancel, install, issue, progress, status } = useLibreOffice();
	const locale = useLocale();
	const t = useTranslate();
	const translateIssue = useTranslateIssue();
	if (status === null) return null;

	const installing = status.state === 'installing';
	const size = formatBytes(status.downloadBytes, locale);

	return (
		<div className='flex flex-col gap-3 bg-muted p-4'>
			<div className='flex items-center justify-between gap-6'>
				<span className='flex flex-col gap-1'>
					<strong className='font-semibold'>LibreOffice</strong>
					<span className='text-xs text-muted-foreground'>
						{status.installedBytes === null ? t('libreoffice.about', { size }) : t('libreoffice.aboutInstalled', { installed: formatBytes(status.installedBytes, locale), size })}
					</span>
				</span>
				{status.state === 'notInstalled' && <Button onClick={() => void install()}>{t('libreoffice.download')}</Button>}
				{installing && (
					<Button onClick={() => void cancel()} variant='outline'>
						{t('shared.cancel')}
					</Button>
				)}
			</div>
			{installing && progress?.phase === 'download' && (
				<>
					<span className='font-mono text-xs'>{`${formatBytes(progress.receivedBytes, locale)} / ${formatBytes(progress.totalBytes, locale)}`}</span>
					<Progress aria-label='LibreOffice' value={(progress.receivedBytes * 100) / progress.totalBytes} />
				</>
			)}
			{installing && progress?.phase !== 'download' && (
				<span className='flex items-center gap-2 text-xs'>
					<Spinner />
					{t(progress === null ? 'libreoffice.starting' : 'libreoffice.installing')}
				</span>
			)}
			{status.state === 'unsupported' && <FieldError>{t('components.unsupported')}</FieldError>}
			{issue !== null && <FieldError>{translateIssue(issue)}</FieldError>}
		</div>
	);
};
