import { useSettings } from '../../shared/stores/settings-store';
import { UserAvatar } from './user-avatar';

/** The user's picture; the name is shown on hover and edited in settings. */
export const ProfileBadge = () => {
	const name = useSettings(state => state.settings?.name ?? '');

	return (
		<div title={name}>
			<UserAvatar className='size-10' fallback={name.slice(0, 1).toUpperCase()} />
		</div>
	);
};
