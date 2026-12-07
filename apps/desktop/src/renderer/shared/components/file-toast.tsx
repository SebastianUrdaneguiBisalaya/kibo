import { Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle } from '@kibo/ui/components/attachment';
import { Progress } from '@kibo/ui/components/progress';
import { CheckIcon, FileIcon, XIcon } from 'lucide-react';

type FileToastProps = {
	closeLabel: string;
	/** Size, status or error shown under the name. */
	description: string;
	name: string;
	onClose: () => void;
	/** Picture of the file, when there is one. */
	preview: string | null;
	/** Percentage of the work done. */
	progress: number;
	state: 'uploading' | 'done' | 'error';
};

/** A file being worked on, as a card at the bottom right. */
export const FileToast = ({ closeLabel, description, name, onClose, preview, progress, state }: FileToastProps) => (
	<div aria-live='polite' className='fixed right-6 bottom-20 z-50 w-80 animate-in shadow-lg fade-in slide-in-from-bottom-2'>
		<Attachment className='w-full' state={state}>
			<AttachmentMedia variant={preview === null ? 'icon' : 'image'}>{preview === null ? <FileIcon /> : <img alt='' src={preview} />}</AttachmentMedia>
			<AttachmentContent>
				<AttachmentTitle>{name}</AttachmentTitle>
				<AttachmentDescription>{description}</AttachmentDescription>
			</AttachmentContent>
			<AttachmentActions>
				{state === 'done' && <CheckIcon className='size-4' />}
				<AttachmentAction aria-label={closeLabel} onClick={onClose}>
					<XIcon />
				</AttachmentAction>
			</AttachmentActions>
			{state === 'uploading' && <Progress aria-label={name} className='w-full **:data-[slot=progress-indicator]:duration-700' value={progress} />}
		</Attachment>
	</div>
);
