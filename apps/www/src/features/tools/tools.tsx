import { type Locale, translate } from '@kibo/i18n';
import { Container } from '@/shared/components/container';
import { Slab } from '@/shared/components/slab';
import { toolCards } from './tool-cards';

export const Tools = ({ locale }: { locale: Locale }) => (
	<Container className='flex flex-col gap-14 pt-36' id='tools'>
		<div className='flex flex-col items-center gap-3.5 text-center' data-reveal='focus'>
			<h2 className='font-heading text-3xl font-semibold tracking-tight text-balance sm:text-[44px]'>{translate(locale, 'www.tools.title')}</h2>
			<p className='text-muted-foreground'>{translate(locale, 'www.tools.text')}</p>
		</div>
		<div className='grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-x-6 gap-y-12'>
			{toolCards(locale).map(card => (
				<article className='flex flex-col gap-4' data-reveal='settle' key={card.name}>
					<Slab aria-hidden className='flex h-60 items-center justify-center p-6 text-xs'>
						<div className='flex w-full max-w-75 flex-col gap-3 border bg-[#111111] p-4 shadow-[0_20px_40px_rgba(0,0,0,.5)]'>{card.mockup}</div>
					</Slab>
					<div className='flex flex-col gap-1.5'>
						<h3 className='font-heading text-xl font-semibold'>{translate(locale, card.name)}</h3>
						<p className='text-sm leading-relaxed text-muted-foreground'>{translate(locale, card.description)}</p>
					</div>
				</article>
			))}
		</div>
	</Container>
);
