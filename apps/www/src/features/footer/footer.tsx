import { type Locale, type MessageKey, translate } from '@kibo/i18n';
import { Container } from '@/shared/components/container';
import { AUTHOR_URL, REPOSITORY_URL } from '@/shared/links';
import { LanguageSwitch } from './language-switch';

const LINKS = [
	{ label: 'www.footer.source', href: REPOSITORY_URL },
	{ label: 'www.footer.contributing', href: `${REPOSITORY_URL}/blob/main/CONTRIBUTING.md` },
	{ label: 'www.footer.security', href: `${REPOSITORY_URL}/blob/main/SECURITY.md` },
] as const satisfies readonly { href: string; label: MessageKey }[];

export const Footer = ({ locale }: { locale: Locale }) => (
	<footer className='border-t'>
		<Container className='flex flex-wrap items-center justify-between gap-5 py-8 text-[13px] text-muted-foreground'>
			<span>
				Kibo · {translate(locale, 'www.footer.tagline')} MIT ©{' '}
				<a className='underline underline-offset-4 hover:text-[#8fbcff]' href={AUTHOR_URL} rel='noreferrer' target='_blank'>
					Sebastian Marat Urdanegui Bisalaya
				</a>
			</span>
			<div className='flex flex-wrap items-center gap-6'>
				{LINKS.map(link => (
					<a className='hover:text-[#8fbcff]' href={link.href} key={link.label} rel='noreferrer' target='_blank'>
						{translate(locale, link.label)}
					</a>
				))}
				<LanguageSwitch locale={locale} />
			</div>
		</Container>
	</footer>
);
