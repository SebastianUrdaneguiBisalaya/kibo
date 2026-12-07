import type { Issue } from '@kibo/core';
import { translateIssue } from '@kibo/i18n';
import { useLocale } from './use-locale';

/** Translates an error returned by a service into the user's language. */
export const useTranslateIssue = () => {
	const locale = useLocale();
	return (issue: Issue) => translateIssue(locale, issue);
};
