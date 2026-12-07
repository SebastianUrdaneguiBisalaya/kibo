import type { MessageKey } from '@kibo/i18n';
import { PASSWORD_MAX_LENGTH } from '@kibo/pdf/contract';
import { FieldError } from '@kibo/ui/components/field';
import { Input } from '@kibo/ui/components/input';
import { useTranslate } from '../../shared/hooks/use-translate';

type PasswordFieldsProps = {
	onChange: (password: string) => void;
	/** Null when the password already exists and is not written twice. */
	onRepeatedChange: ((password: string) => void) | null;
	repeated: string;
	value: string;
};

/** The password to set, written twice, or the one that opens the PDFs. */
export const PasswordFields = ({ onChange, onRepeatedChange, repeated, value }: PasswordFieldsProps) => {
	const t = useTranslate();

	const field = (label: MessageKey, current: string, change: (password: string) => void) => (
		<label className='flex items-center justify-between gap-6'>
			<span>{t(label)}</span>
			<Input autoComplete='off' className='w-80' maxLength={PASSWORD_MAX_LENGTH} onChange={event => change(event.currentTarget.value)} type='password' value={current} />
		</label>
	);

	return (
		<div className='flex flex-col gap-3 text-xs'>
			{field('password.label', value, onChange)}
			{onRepeatedChange !== null && field('password.repeat', repeated, onRepeatedChange)}
			{onRepeatedChange !== null && repeated !== '' && repeated !== value && <FieldError>{t('password.mismatch')}</FieldError>}
		</div>
	);
};
