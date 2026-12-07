import logo from '../../../../public/kivo-logo.png';

/** The app's logo and name. */
export const Brand = () => (
	<span className='flex items-center gap-2 font-heading text-lg font-semibold'>
		<img alt='' className='size-8' src={logo} />
		Kibo
	</span>
);
