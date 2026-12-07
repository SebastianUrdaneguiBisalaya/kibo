import { Slider } from '@kibo/ui/components/slider';
import { useTranslate } from '../../shared/hooks/use-translate';

/** How much to compress: lower is lighter. */
export const QualityField = ({ onChange, value }: { onChange: (quality: number) => void; value: number }) => {
	const t = useTranslate();

	return (
		<div className='flex flex-1 flex-col gap-2 text-xs'>
			<span className='flex justify-between'>
				<span>{t('options.quality')}</span>
				<span className='font-mono'>{value}</span>
			</span>
			<Slider aria-label={t('options.quality')} max={100} min={1} onValueChange={next => onChange(typeof next === 'number' ? next : (next[0] ?? value))} value={[value]} />
			<span className='flex justify-between text-muted-foreground'>
				<span>{t('options.lighter')}</span>
				<span>{t('options.better')}</span>
			</span>
		</div>
	);
};
