import { Avatar, AvatarFallback, AvatarImage } from '@kibo/ui/components/avatar';
import { useSettings } from '../../shared/stores/settings-store';

/** The user's name and picture; nothing until they set a name. */
export const ProfileBadge = () => {
	const name = useSettings(state => state.settings?.name ?? '');
	const avatar = useSettings(state => state.avatar);
	if (name === '') return null;

	return (
		<div className='flex items-center gap-3'>
			<span className='text-sm'>{name}</span>
			<Avatar>
				{avatar !== null && <AvatarImage alt='' src={avatar} />}
				<AvatarFallback>{name.slice(0, 1).toUpperCase()}</AvatarFallback>
			</Avatar>
		</div>
	);
};
