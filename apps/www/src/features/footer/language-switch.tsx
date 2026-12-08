import { LOCALES, type Locale, translate } from '@kibo/i18n';
import { toggleVariants } from '@kibo/ui/components/toggle';
import { cn } from 'cn';

/** English or Spanish, side by side like the app's language choice. They are links: the language lives in the URL. */
export const LanguageSwitch = ({ locale }: { locale: Locale }) => (
	<nav aria-label={translate(locale, 'settings.language')} className='flex'>
		{LOCALES.map(option => (
			<a
				aria-current={option === locale ? 'page' : undefined}
				className={cn(toggleVariants({ size: 'sm', variant: 'outline' }), 'not-first:border-l-0 aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground')}
				href={`/${option}`}
				hrefLang={option}
				key={option}
				lang={option}
			>
				{translate(locale, `settings.language.${option}`)}
			</a>
		))}
	</nav>
);
