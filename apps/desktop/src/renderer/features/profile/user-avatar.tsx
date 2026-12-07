import { Avatar, AvatarFallback, AvatarImage } from '@kibo/ui/components/avatar';
import type { ReactNode } from 'react';
import { useSettings } from '../../shared/stores/settings-store';

/** The user's picture, or `fallback` while there is none. */
export const UserAvatar = ({ className, fallback }: { className?: string; fallback: ReactNode }) => {
	const avatar = useSettings(state => state.avatar);

	return (
		<Avatar className={className}>
			{avatar !== null && <AvatarImage alt='' src={avatar} />}
			<AvatarFallback>{fallback}</AvatarFallback>
		</Avatar>
	);
};
