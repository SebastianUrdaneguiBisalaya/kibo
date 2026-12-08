import { isLocale, LOCALES, translate } from '@kibo/i18n';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import '../globals.css';

export const dynamicParams = false;

export const generateStaticParams = () => LOCALES.map(lang => ({ lang }));

export const generateMetadata = async ({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> => {
	const { lang } = await params;
	if (!isLocale(lang)) return {};
	return { title: translate(lang, 'www.title'), description: translate(lang, 'www.hero.text') };
};

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
	const { lang } = await params;
	if (!isLocale(lang)) notFound();

	return (
		<html className='dark antialiased' lang={lang}>
			<body>{children}</body>
		</html>
	);
}
