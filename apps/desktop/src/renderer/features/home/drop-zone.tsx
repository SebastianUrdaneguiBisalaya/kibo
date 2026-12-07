import { Button } from '@kibo/ui/components/button';
import { UploadIcon } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useAddFiles } from './use-add-files';

/** Drop files on it, or click to choose them with the native dialog. */
export const DropZone = () => {
	const { drop, pick } = useAddFiles();
	const t = useTranslate();
	// The page's own file input is not used: only dropped files and the native dialog give Kibo access to a file.
	const { getRootProps, isDragActive } = useDropzone({ noClick: true, noKeyboard: true, onDrop: files => void drop(files) });

	return (
		<div {...getRootProps()}>
			<Button className={`h-36 w-full gap-4 border-dashed bg-muted text-base normal-case ${isDragActive ? 'border-foreground' : 'border-input'}`} onClick={() => void pick()} variant='outline'>
				<UploadIcon className='size-6' />
				{t(isDragActive ? 'home.dropActive' : 'home.drop')}
			</Button>
		</div>
	);
};
