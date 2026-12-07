import icon from '../../../../public/kibo-icon.png';

/** The app's icon and name. */
export const Brand = () => (
	<span className='flex items-center gap-2 font-heading text-lg font-semibold'>
		<img alt='' className='size-8' src={icon} />
		Kibo
	</span>
);
