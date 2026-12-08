import { type Locale, translate } from '@kibo/i18n';
import Image from 'next/image';
import { Container } from '@/shared/components/container';
import { DownloadLink } from '@/shared/components/download-link';
import { DOWNLOAD_URLS } from '@/shared/links';

export const Download = ({ locale }: { locale: Locale }) => (
	<Container className='flex flex-col items-center gap-7 pt-40 pb-30 text-center' id='download'>
		<Image alt={translate(locale, 'www.download.logo')} className='size-30' data-reveal='settle' height={120} src='/kivo-logo.png' width={120} />
		<h2 className='font-heading text-4xl font-medium tracking-tighter sm:text-[56px]' data-reveal='focus'>
			{translate(locale, 'www.download.title')}
		</h2>
		<div className='flex flex-wrap justify-center gap-3' data-reveal='settle'>
			<DownloadLink href={DOWNLOAD_URLS.macArm} system='macos'>
				macOS Apple Silicon
			</DownloadLink>
			<DownloadLink href={DOWNLOAD_URLS.macIntel} system='macos'>
				macOS Intel
			</DownloadLink>
			<DownloadLink href={DOWNLOAD_URLS.windows} system='windows'>
				Windows .exe
			</DownloadLink>
		</div>
		<p className='max-w-md text-[13px] leading-relaxed text-muted-foreground'>{translate(locale, 'www.download.note')}</p>
	</Container>
);
