import { Progress } from '@kibo/ui/components/progress';
import { CheckIcon } from 'lucide-react';
import { createPortal } from 'react-dom';
import { FileCard } from './file-card';

type FileToastProps = {
	closeLabel: string;
	/** Size, status or error shown under the name. */
	description: string;
	name: string;
	onClose: () => void;
	preview: string | null;
	/** Percentage of the work done. */
	progress: number;
	state: 'uploading' | 'done' | 'error';
};

/** A file being worked on, as a card at the bottom right. */
export const FileToast = ({ closeLabel, description, name, onClose, preview, progress, state }: FileToastProps) =>
	// In the body, so a dialog it is used in does not become its frame.
	createPortal(
		<div aria-live='polite' className='fixed right-6 bottom-20 z-50 w-80 animate-in shadow-lg fade-in slide-in-from-bottom-2'>
			<FileCard description={description} name={name} preview={preview} remove={{ label: closeLabel, run: onClose }} state={state} status={state === 'done' && <CheckIcon className='size-4' />}>
				{state === 'uploading' && <Progress aria-label={name} className='w-full **:data-[slot=progress-indicator]:duration-700' value={progress} />}
			</FileCard>
		</div>,
		document.body
	);
