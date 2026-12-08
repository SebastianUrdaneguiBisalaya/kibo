import { type Locale, translate } from '@kibo/i18n';
import { cn } from 'cn';

export const FormatMockup = ({ locale }: { locale: Locale }) => (
	<>
		<p className='text-muted-foreground'>{translate(locale, 'options.format')}</p>
		<div className='grid grid-cols-4 border border-input text-center font-bold'>
			{['PNG', 'JPG', 'WEBP', 'AVIF'].map(format => (
				<span className={cn('py-2', format === 'WEBP' && 'bg-primary text-primary-foreground')} key={format}>
					{format}
				</span>
			))}
		</div>
		<div className='flex justify-between border-b border-input pb-1.5'>
			<span className='text-muted-foreground'>{translate(locale, 'options.maxSide')}</span>
			<span className='font-mono'>1600</span>
		</div>
	</>
);
