import { isLocale } from '@kibo/i18n';
import { notFound } from 'next/navigation';
import { AppMockup } from '@/features/app-mockup/app-mockup';
import { Download } from '@/features/download/download';
import { Footer } from '@/features/footer/footer';
import { Hero } from '@/features/hero/hero';
import { Navbar } from '@/features/navbar/navbar';
import { Tools } from '@/features/tools/tools';
import { SmoothPage } from '@/shared/motion/smooth-page';

export default async function Home({ params }: PageProps<'/[lang]'>) {
	const { lang } = await params;
	if (!isLocale(lang)) notFound();

	return (
		<SmoothPage>
			<Navbar locale={lang} />
			<main>
				<Hero locale={lang} />
				<AppMockup locale={lang} />
				<Tools locale={lang} />
				<Download locale={lang} />
			</main>
			<Footer locale={lang} />
		</SmoothPage>
	);
}
