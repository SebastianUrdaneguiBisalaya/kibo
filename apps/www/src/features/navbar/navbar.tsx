import { type Locale, translate } from '@kibo/i18n';
import { Brand } from '@/shared/components/brand';
import { Container } from '@/shared/components/container';
import { REPOSITORY_URL } from '@/shared/links';

export const Navbar = ({ locale }: { locale: Locale }) => (
	<Container>
		<nav className='flex min-h-22 flex-wrap items-center justify-between gap-4'>
			<a className='flex min-h-11 items-center text-xl' href='#top'>
				<Brand />
			</a>
			<div className='flex flex-wrap items-center gap-8 text-sm'>
				<a className='text-muted-foreground hover:text-[#8fbcff]' href='#tools'>
					{translate(locale, 'www.nav.tools')}
				</a>
				<a className='text-muted-foreground hover:text-[#8fbcff]' href={REPOSITORY_URL} rel='noreferrer' target='_blank'>
					GitHub
				</a>
				<a className='border-b-2 border-[#8fbcff] py-3 font-bold hover:text-[#8fbcff]' href='#download'>
					{translate(locale, 'www.nav.download')}
				</a>
			</div>
		</nav>
	</Container>
);
