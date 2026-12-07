import type { ReactNode } from 'react';
import { ProfileBadge } from '../../features/profile/profile-badge';
import { SettingsButton } from '../../features/settings/settings-button';

/** The layout every screen shares: no sidebar, the profile at the top right, settings at the bottom right, centered content. */
export const AppShell = ({ children }: { children: ReactNode }) => (
	<div className='mx-auto flex min-h-screen w-full max-w-5xl flex-col px-12'>
		<header className='flex items-center justify-between py-6'>
			<span className='font-heading text-lg font-semibold'>Kibo</span>
			<ProfileBadge />
		</header>
		<main className='flex-1 pt-10 pb-24'>{children}</main>
		<SettingsButton />
	</div>
);
