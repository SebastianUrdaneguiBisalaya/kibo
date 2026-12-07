import { useSettings } from '../../shared/stores/settings-store';
import { UserAvatar } from './user-avatar';

/** The user's name and picture. */
export const ProfileBadge = () => {
	const name = useSettings(state => state.settings?.name ?? '');

	return (
		<div className='flex items-center gap-3'>
			<span className='text-sm'>{name}</span>
			<UserAvatar fallback={name.slice(0, 1).toUpperCase()} />
		</div>
	);
};
