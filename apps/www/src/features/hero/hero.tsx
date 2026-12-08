import { type Locale, translate } from '@kibo/i18n';
import { Container } from '@/shared/components/container';
import { DownloadLink } from '@/shared/components/download-link';

export const Hero = ({ locale }: { locale: Locale }) => (
	<Container className='flex flex-col items-center gap-7 pt-20 pb-16 text-center sm:pt-28' id='top'>
		<div className='relative'>
			{/* A soft light in Kibo's blue behind the title only. */}
			<div
				aria-hidden
				className='pointer-events-none absolute top-1/2 left-1/2 aspect-[1.7] w-[1080px] max-w-[130%] -translate-1/2 rounded-full bg-[radial-gradient(closest-side,#3d9bff,transparent)] opacity-28 blur-[40px]'
			/>
			<h1 className='relative max-w-4xl font-heading text-[clamp(44px,7vw,84px)] leading-[1.02] font-semibold tracking-tighter text-balance' data-reveal='focus'>
				{translate(locale, 'www.hero.title')}
			</h1>
		</div>
		<p className='relative max-w-xl text-lg leading-relaxed text-muted-foreground' data-reveal='focus'>
			{translate(locale, 'www.hero.text')}
		</p>
		<div className='relative flex flex-wrap justify-center gap-3' data-reveal='settle'>
			<DownloadLink href='#download' system='macos'>
				{translate(locale, 'www.hero.macos')}
			</DownloadLink>
			<DownloadLink href='#download' system='windows' variant='outline'>
				{translate(locale, 'www.hero.windows')}
			</DownloadLink>
		</div>
		<p className='font-mono text-xs text-muted-foreground' data-reveal='wipe'>
			{translate(locale, 'www.hero.note')}
		</p>
	</Container>
);
