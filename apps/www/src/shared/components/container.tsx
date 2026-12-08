import { cn } from 'cn';
import type { ComponentProps } from 'react';

/** The width every section of the page shares. */
export const Container = ({ className, ...props }: ComponentProps<'div'>) => <div className={cn('mx-auto w-full max-w-6xl px-6', className)} {...props} />;
