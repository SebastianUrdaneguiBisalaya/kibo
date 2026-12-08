import { type Locale, translate } from '@kibo/i18n';

export const CompressMockup = ({ file, locale }: { file: string; locale: Locale }) => (
	<>
		<div className='flex justify-between gap-2'>
			<span>{file}</span>
			<span className='text-muted-foreground'>
				<s>4.2 MB</s> <b className='text-foreground'>1.1 MB</b>
			</span>
		</div>
		<div className='h-1 bg-border'>
			<div className='h-1 w-1/4 bg-primary' />
		</div>
		<div className='flex justify-between text-muted-foreground'>
			<span>{translate(locale, 'options.quality')}</span>
			<span>75</span>
		</div>
		<div className='h-0.5 bg-input'>
			<div className='h-0.5 w-3/4 bg-primary' />
		</div>
	</>
);
