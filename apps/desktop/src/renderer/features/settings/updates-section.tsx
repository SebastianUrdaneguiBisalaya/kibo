import type { AppUpdateState } from '@kibo/core';
import type { MessageKey } from '@kibo/i18n';
import { Button } from '@kibo/ui/components/button';
import { Spinner } from '@kibo/ui/components/spinner';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useUpdates } from './use-updates';

const MESSAGES: Record<AppUpdateState, MessageKey> = {
	available: 'updates.available',
	checking: 'updates.checking',
	downloading: 'updates.downloading',
	error: 'updates.error',
	idle: 'updates.idle',
	ready: 'updates.ready',
	unsupported: 'updates.unsupported',
	upToDate: 'updates.upToDate',
};

/** The version, whether there is a newer one, and what can be done about it. */
export const UpdatesSection = () => {
	const { check, install, status } = useUpdates();
	const t = useTranslate();
	if (status === null) return null;

	const { currentVersion, downloadUrl, latestVersion, state } = status;
	const busy = state === 'checking' || state === 'downloading';

	return (
		<div className='flex items-center justify-between gap-6'>
			<span className='flex items-center gap-2'>
				{busy && <Spinner />}
				{`${t('updates.version', { version: currentVersion })} · ${t(MESSAGES[state], { version: latestVersion ?? '' })}`}
			</span>
			{state === 'ready' && <Button onClick={install}>{t('updates.install')}</Button>}
			{/* The main process opens the release page in the browser. */}
			{state === 'available' && downloadUrl !== null && <Button onClick={() => window.open(downloadUrl)}>{t('updates.download')}</Button>}
			{state !== 'ready' && state !== 'available' && (
				<Button disabled={busy || state === 'unsupported'} onClick={check} variant='outline'>
					{t('updates.check')}
				</Button>
			)}
		</div>
	);
};
