import { cn } from 'cn';
import type { ComponentProps } from 'react';

/** A mockup's backdrop: the image in `public/background.png`, or a flat gray while it loads. */
export const Slab = ({ className, ...props }: ComponentProps<'div'>) => (
	<div className={cn('border bg-[#1b1b1b] bg-cover bg-center', className)} style={{ backgroundImage: 'url(/background.png)' }} {...props} />
);
