import { useSettings } from '../../shared/stores/settings-store';
import { UserAvatar } from './user-avatar';

/** The user's name and picture; nothing until they set a name. */
export const ProfileBadge = () => {
	const name = useSettings(state => state.settings?.name ?? '');
	if (name === '') return null;

	return (
		<div className='flex items-center gap-3'>
			<span className='text-sm'>{name}</span>
			<UserAvatar fallback={name.slice(0, 1).toUpperCase()} />
		</div>
	);
};
