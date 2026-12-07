import { Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle } from '@kibo/ui/components/attachment';
import { FileIcon, XIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

type FileCardProps = {
	/** Shown under the card's content, such as a progress bar. */
	children?: ReactNode;
	description: string;
	name: string;
	/** Picture of the file, when there is one. */
	preview: string | null;
	remove: { label: string; run: () => void };
	/** Shown before the remove button. */
	status?: ReactNode;
	state?: ComponentProps<typeof Attachment>['state'];
};

/** A file with its picture, name, a line about it and a button to remove it. */
export const FileCard = ({ children, description, name, preview, remove, state, status }: FileCardProps) => (
	<Attachment className='w-full' state={state}>
		<AttachmentMedia variant={preview === null ? 'icon' : 'image'}>{preview === null ? <FileIcon /> : <img alt='' src={preview} />}</AttachmentMedia>
		<AttachmentContent>
			<AttachmentTitle>{name}</AttachmentTitle>
			<AttachmentDescription>{description}</AttachmentDescription>
		</AttachmentContent>
		<AttachmentActions>
			{status}
			<AttachmentAction aria-label={remove.label} onClick={remove.run}>
				<XIcon />
			</AttachmentAction>
		</AttachmentActions>
		{children}
	</Attachment>
);
