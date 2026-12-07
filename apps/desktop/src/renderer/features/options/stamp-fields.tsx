import { NUMBER_POSITIONS, type NumberPosition, WATERMARK_OPACITIES, WATERMARK_POSITIONS, type WatermarkPosition } from '@kibo/pdf/contract';
import { Input } from '@kibo/ui/components/input';
import { ChoiceField } from '../../shared/components/choice-field';
import { useTranslate } from '../../shared/hooks/use-translate';

export type Stamp = {
	numbers: NumberPosition | 'none';
	opacity: (typeof WATERMARK_OPACITIES)[number];
	position: WatermarkPosition;
	/** Empty adds no watermark. */
	text: string;
};

export const NEW_STAMP: Stamp = { numbers: 'none', opacity: '30', position: 'center', text: '' };

/** The watermark and the page numbers to stamp. */
export const StampFields = ({ onChange, value }: { onChange: (stamp: Stamp) => void; value: Stamp }) => {
	const t = useTranslate();

	return (
		<div className='flex flex-col gap-3 text-xs'>
			<label className='flex items-center justify-between gap-6'>
				<span>{t('stamp.text')}</span>
				<Input className='w-80' maxLength={100} onChange={event => onChange({ ...value, text: event.currentTarget.value })} placeholder={t('stamp.textPlaceholder')} value={value.text} />
			</label>
			<ChoiceField
				label={t('stamp.position')}
				onChange={position => onChange({ ...value, position })}
				options={WATERMARK_POSITIONS.map(position => ({ label: t(`stamp.position.${position}`), value: position }))}
				value={value.position}
			/>
			<ChoiceField
				label={t('stamp.opacity')}
				onChange={opacity => onChange({ ...value, opacity })}
				options={WATERMARK_OPACITIES.map(opacity => ({ label: `${opacity}%`, value: opacity }))}
				value={value.opacity}
			/>
			<ChoiceField
				label={t('stamp.numbers')}
				onChange={numbers => onChange({ ...value, numbers })}
				options={(['none', ...NUMBER_POSITIONS] as const).map(numbers => ({ label: t(`stamp.numbers.${numbers}`), value: numbers }))}
				value={value.numbers}
			/>
		</div>
	);
};
