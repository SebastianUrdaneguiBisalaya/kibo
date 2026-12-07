import { zodResolver } from '@hookform/resolvers/zod';
import type { Issue } from '@kibo/core';
import { settingsSchema } from '@kibo/settings/contract';
import { Button } from '@kibo/ui/components/button';
import { Field, FieldError, FieldLabel } from '@kibo/ui/components/field';
import { Input } from '@kibo/ui/components/input';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';
import { useSettings } from '../../shared/stores/settings-store';

const formSchema = z.object({ name: settingsSchema.shape.name.min(1) });

type NameFormProps = {
	autoFocus?: boolean;
	/** Between the input and the button. */
	children?: ReactNode;
	inputClassName?: string;
	submitLabel: string;
};

/** Edits and saves the user's name, which is required. */
export const NameForm = ({ autoFocus, children, inputClassName, submitLabel }: NameFormProps) => {
	const save = useSettings(state => state.save);
	const name = useSettings(state => state.settings?.name ?? '');
	const [issue, setIssue] = useState<Issue | null>(null);
	const t = useTranslate();
	const translateIssue = useTranslateIssue();
	const { formState, handleSubmit, register } = useForm({ defaultValues: { name }, resolver: zodResolver(formSchema) });
	const invalid = formState.errors.name !== undefined;

	return (
		<form className='flex flex-col gap-6' noValidate onSubmit={handleSubmit(async values => setIssue(await save(values)))}>
			<Field data-invalid={invalid}>
				<FieldLabel htmlFor='name'>{t('profile.name')}</FieldLabel>
				<Input aria-invalid={invalid} autoFocus={autoFocus} className={inputClassName} id='name' maxLength={80} required {...register('name')} />
				{invalid && <FieldError>{t('profile.nameRequired')}</FieldError>}
			</Field>
			{children}
			{issue !== null && <FieldError>{translateIssue(issue)}</FieldError>}
			<Button className='self-start' disabled={formState.isSubmitting} type='submit'>
				{submitLabel}
			</Button>
		</form>
	);
};
