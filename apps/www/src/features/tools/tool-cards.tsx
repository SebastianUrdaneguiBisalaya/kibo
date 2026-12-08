import { type Locale, type MessageKey, translate } from '@kibo/i18n';
import type { ReactNode } from 'react';
import { CompressMockup } from './mockups/compress-mockup';
import { FormatMockup } from './mockups/format-mockup';
import { OfficeMockup } from './mockups/office-mockup';
import { PagesMockup } from './mockups/pages-mockup';
import { PasswordMockup } from './mockups/password-mockup';
import { StampMockup } from './mockups/stamp-mockup';

type ToolCard = {
	description: MessageKey;
	mockup: ReactNode;
	name: MessageKey;
};

/** One card per tool, with its picture in the given language. */
export const toolCards = (locale: Locale): ToolCard[] => {
	const t = (key: MessageKey) => translate(locale, key);

	return [
		{ name: 'tools.compressImages', description: 'www.tools.compressImages', mockup: <CompressMockup file={t('www.mock.photo')} locale={locale} /> },
		{ name: 'tools.convertImages', description: 'www.tools.convertImages', mockup: <FormatMockup locale={locale} /> },
		{
			name: 'tools.imagesToPdf',
			description: 'www.tools.imagesToPdf',
			mockup: (
				<PagesMockup
					action={t('images.action')}
					pages={[
						{ label: 'a.jpg', className: 'bg-[#8f8f8c]' },
						{ label: 'b.png', className: 'bg-[#b5b5b1]' },
						{ label: 'c.jpg', className: 'bg-[#6f6f6c]' },
					]}
				/>
			),
		},
		{
			name: 'tools.merge',
			description: 'www.tools.merge',
			mockup: <PagesMockup action={t('www.mock.merge')} pages={[{ label: 'A·1' }, { label: 'B·1', className: '-translate-y-2.5 outline-2 outline-[#6ea8ff]' }, { label: 'A·2' }]} />,
		},
		{
			name: 'tools.organize',
			description: 'www.tools.organize',
			mockup: <PagesMockup action={t('www.mock.save')} pages={[{ label: '1' }, { label: '2', className: 'rotate-90' }, { label: '3', className: 'opacity-25' }]} />,
		},
		{ name: 'tools.split', description: 'www.tools.split', mockup: <PagesMockup action={t('www.mock.split')} pages={[{ label: '1–3' }, { label: '4–6' }, { label: '7–9' }]} /> },
		{ name: 'tools.compressPdf', description: 'www.tools.compressPdf', mockup: <CompressMockup file={t('www.mock.contract')} locale={locale} /> },
		{
			name: 'tools.pdfToImages',
			description: 'www.tools.pdfToImages',
			mockup: <PagesMockup action={t('www.mock.export')} pages={[{ label: 'p1.jpg' }, { label: 'p2.jpg' }, { label: 'p3.jpg' }]} />,
		},
		{ name: 'tools.stamp', description: 'www.tools.stamp', mockup: <StampMockup text={t('www.mock.watermark')} /> },
		{ name: 'tools.protect', description: 'www.tools.protect', mockup: <PasswordMockup action={t('password.protect')} file={t('www.mock.contract')} locked /> },
		{ name: 'tools.unlock', description: 'www.tools.unlock', mockup: <PasswordMockup action={t('password.unlock')} file={t('www.mock.contract')} locked={false} /> },
		{ name: 'www.tools.officeName', description: 'www.tools.office', mockup: <OfficeMockup files={[t('www.mock.report'), t('www.mock.slides')]} /> },
	];
};
