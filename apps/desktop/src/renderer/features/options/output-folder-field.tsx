import { Button } from '@kibo/ui/components/button';
import { FolderIcon, XIcon } from 'lucide-react';
import { fileName } from '../../shared/format/file-name';
import { useTranslate } from '../../shared/hooks/use-translate';

/** Where the results are saved: next to each original, or in a folder chosen with the native dialog. */
export const OutputFolderField = ({ onChange, value }: { onChange: (folder: string | null) => void; value: string | null }) => {
	const t = useTranslate();

	const choose = async () => {
		const result = await window.desktop.files.pickFolder();
		if (result.ok && result.value.path !== null) onChange(result.value.path);
	};

	return (
		<div className='flex items-center'>
			<Button className='max-w-64 normal-case' onClick={() => void choose()} title={value ?? undefined} variant='outline'>
				<FolderIcon />
				<span className='truncate'>{value === null ? t('options.nextToOriginal') : fileName(value)}</span>
			</Button>
			{value !== null && (
				<Button aria-label={t('options.nextToOriginal')} onClick={() => onChange(null)} size='icon' variant='ghost'>
					<XIcon />
				</Button>
			)}
		</div>
	);
};
