import type { ReactNode } from 'react';
import { ProfileBadge } from '../../features/profile/profile-badge';
import { SettingsDialog } from '../../features/settings/settings-dialog';
import { Brand } from '../components/brand';

/** The layout every screen shares: no sidebar, the profile and settings at the top right, centered content. */
export const AppShell = ({ children }: { children: ReactNode }) => (
	<div className='mx-auto flex min-h-screen w-full max-w-5xl flex-col px-12'>
		<header className='flex items-center justify-between py-6'>
			<Brand />
			<div className='flex items-center gap-4'>
				<ProfileBadge />
				<SettingsDialog />
			</div>
		</header>
		<main className='flex-1 pt-10 pb-24'>{children}</main>
	</div>
);
