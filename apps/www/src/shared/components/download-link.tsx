import { buttonVariants } from '@kibo/ui/components/button';
import { AppleDark, AppleLight, Windows } from '@ridemountainpig/svgl-react';
import { cn } from 'cn';
import type { ReactNode } from 'react';

type DownloadLinkProps = {
	children: ReactNode;
	href: string;
	system: 'macos' | 'windows';
	variant?: 'default' | 'outline';
};

/** A call to action to download Kibo for one system, with that system's icon. */
export const DownloadLink = ({ children, href, system, variant = 'default' }: DownloadLinkProps) => {
	// The Apple logo has no color of its own: dark on the filled button, white on the outlined one.
	const Apple = variant === 'default' ? AppleLight : AppleDark;
	const Icon = system === 'macos' ? Apple : Windows;

	return (
		<a className={cn(buttonVariants({ size: 'lg', variant }), 'h-13 gap-3')} href={href}>
			<span aria-hidden className='size-4'>
				<Icon />
			</span>
			{children}
		</a>
	);
};
