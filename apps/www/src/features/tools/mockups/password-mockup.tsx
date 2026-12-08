import { LockIcon, LockOpenIcon } from 'lucide-react';
import { MockupAction } from './mockup-action';

export const PasswordMockup = ({ action, file, locked }: { action: string; file: string; locked: boolean }) => {
	const Icon = locked ? LockIcon : LockOpenIcon;

	return (
		<>
			<div className='flex items-center gap-2.5'>
				<Icon aria-hidden className='size-4.5' />
				<span>{file}</span>
			</div>
			<p className='border-b border-input pb-1.5 text-base tracking-[.2em]'>••••••••</p>
			<MockupAction>{action}</MockupAction>
		</>
	);
};
