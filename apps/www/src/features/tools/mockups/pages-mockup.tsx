import { cn } from 'cn';
import { MockupAction } from './mockup-action';

type Page = {
	className?: string;
	label: string;
};

/** A row of small pages and the button that works on them. */
export const PagesMockup = ({ action, pages }: { action: string; pages: readonly Page[] }) => (
	<>
		<div className='flex items-end justify-center gap-2.5'>
			{pages.map(page => (
				<div className='flex flex-col items-center gap-1.5' key={page.label}>
					<div className={cn('flex h-19 w-14 flex-col gap-1.5 bg-[#e9e9e7] px-2 py-2.5', page.className)}>
						<span className='h-1 bg-[#bbb]' />
						<span className='h-1 w-[70%] bg-[#ccc]' />
						<span className='h-1 w-[85%] bg-[#ccc]' />
					</div>
					<span className='font-mono text-muted-foreground'>{page.label}</span>
				</div>
			))}
		</div>
		<MockupAction>{action}</MockupAction>
	</>
);
