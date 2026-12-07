import { zodResolver } from '@hookform/resolvers/zod';
import type { Issue } from '@kibo/core';
import { settingsSchema } from '@kibo/settings/contract';
import { Button } from '@kibo/ui/components/button';
import { Field, FieldError, FieldLabel } from '@kibo/ui/components/field';
import { Input } from '@kibo/ui/components/input';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Brand } from '../../shared/components/brand';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';
import { useSettings } from '../../shared/stores/settings-store';
import { AvatarPicker } from '../profile/avatar-picker';

const formSchema = z.object({ name: settingsSchema.shape.name.min(1) });

/** Shown until there is a name: asks for it (required) and for an optional picture. */
export const OnboardingScreen = () => {
	const save = useSettings(state => state.save);
	const [issue, setIssue] = useState<Issue | null>(null);
	const t = useTranslate();
	const translateIssue = useTranslateIssue();
	const { formState, handleSubmit, register } = useForm({ defaultValues: { name: '' }, resolver: zodResolver(formSchema) });

	return (
		<main className='mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center gap-8 px-12 py-10'>
			<Brand />
			<h1 className='font-heading text-5xl font-medium tracking-tight'>{t('onboarding.title')}</h1>
			<form className='flex flex-col gap-8' noValidate onSubmit={handleSubmit(async ({ name }) => setIssue(await save({ name })))}>
				<Field data-invalid={formState.errors.name !== undefined}>
					<FieldLabel htmlFor='name'>{t('profile.name')}</FieldLabel>
					<Input aria-invalid={formState.errors.name !== undefined} autoFocus className='h-14 text-2xl md:text-2xl' id='name' maxLength={80} required {...register('name')} />
					{formState.errors.name !== undefined && <FieldError>{t('profile.nameRequired')}</FieldError>}
				</Field>
				<AvatarPicker />
				{issue !== null && <FieldError>{translateIssue(issue)}</FieldError>}
				<Button className='self-start' disabled={formState.isSubmitting} type='submit'>
					{t('onboarding.start')}
				</Button>
			</form>
		</main>
	);
};
