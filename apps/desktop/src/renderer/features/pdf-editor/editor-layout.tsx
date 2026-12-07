import type { Issue } from '@kibo/core';
import { Button } from '@kibo/ui/components/button';
import { FieldError } from '@kibo/ui/components/field';
import type { ReactNode } from 'react';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';
import { OutputFolderField } from '../options/output-folder-field';

type EditorLayoutProps = {
	action: { disabled: boolean; label: string; run: () => void };
	children: ReactNode;
	folder: { onChange: (folder: string | null) => void; value: string | null };
	hint: string;
	issue: Issue | null;
	onBack: () => void;
	/** A second way to finish, beside the main one. */
	secondary?: { disabled: boolean; label: string; run: () => void };
	title: string;
};

/** What the merge and split screens share: title, way back, output folder, action and error. */
export const EditorLayout = ({ action, children, folder, hint, issue, onBack, secondary, title }: EditorLayoutProps) => {
	const t = useTranslate();
	const translateIssue = useTranslateIssue();

	return (
		<section className='flex flex-col gap-6'>
			<div className='flex items-end justify-between gap-6'>
				<div className='flex min-w-0 flex-col gap-1'>
					<h1 className='font-heading text-3xl font-medium tracking-tight'>{title}</h1>
					<p className='truncate text-sm text-muted-foreground'>{hint}</p>
				</div>
				<Button onClick={onBack} variant='link'>
					{t('editor.back')}
				</Button>
			</div>
			<div className='flex items-center justify-end gap-6'>
				<OutputFolderField onChange={folder.onChange} value={folder.value} />
				{secondary !== undefined && (
					<Button disabled={secondary.disabled} onClick={secondary.run} variant='outline'>
						{secondary.label}
					</Button>
				)}
				<Button disabled={action.disabled} onClick={action.run}>
					{action.label}
				</Button>
			</div>
			{issue !== null && <FieldError>{translateIssue(issue)}</FieldError>}
			{children}
		</section>
	);
};
