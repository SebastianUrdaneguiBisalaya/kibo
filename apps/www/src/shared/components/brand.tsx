import Image from 'next/image';

/** The logo and name, at the size of its text. */
export const Brand = () => (
	<span className='flex items-center gap-2 font-heading font-semibold'>
		<Image alt='' className='size-8' height={32} src='/kivo-logo.png' width={32} />
		Kibo
	</span>
);
