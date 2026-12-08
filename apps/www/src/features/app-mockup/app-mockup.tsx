import { type Locale, translate } from '@kibo/i18n';
import { Avatar, AvatarFallback } from '@kibo/ui/components/avatar';
import { Button } from '@kibo/ui/components/button';
import { SettingsIcon, UploadIcon } from 'lucide-react';
import { Brand } from '@/shared/components/brand';
import { Container } from '@/shared/components/container';
import { Slab } from '@/shared/components/slab';
import { APP_TOOLS } from './app-tools';

/** A picture of the app's home screen: it looks like the app but nothing in it can be used. */
export const AppMockup = ({ locale }: { locale: Locale }) => (
	<Container>
		<Slab className='p-3 sm:p-[6%]' data-reveal='settle'>
			<div className='border bg-[#111111] shadow-[0_40px_80px_rgba(0,0,0,.55)]' inert>
				<div className='flex h-9 items-center gap-2 border-b px-3.5'>
					<span className='size-2.5 rounded-full bg-[#3a3a3a]' />
					<span className='size-2.5 rounded-full bg-[#3a3a3a]' />
					<span className='size-2.5 rounded-full bg-[#3a3a3a]' />
				</div>
				<div className='flex flex-col gap-6 px-4 pt-6 pb-9 sm:px-[8%]'>
					<div className='flex items-center justify-between'>
						<Brand />
						<div className='flex items-center gap-3'>
							<Avatar>
								<AvatarFallback>A</AvatarFallback>
							</Avatar>
							<Button size='icon' variant='ghost'>
								<SettingsIcon className='size-5' />
							</Button>
						</div>
					</div>
					<p className='pt-3 font-heading text-2xl font-semibold sm:text-3xl'>{translate(locale, 'shell.greeting', { name: 'Alex' })}</p>
					<Button className='h-auto min-h-24 w-full gap-3 border-dashed border-input bg-muted py-4 whitespace-normal normal-case' variant='outline'>
						<UploadIcon className='size-5' />
						{translate(locale, 'home.drop')}
					</Button>
					{APP_TOOLS.map(({ group, tools }) => (
						<div className='flex flex-col gap-2.5' key={group}>
							<p className='text-[11px] font-bold tracking-widest text-muted-foreground uppercase'>{translate(locale, group)}</p>
							<div className='grid grid-cols-2 pt-px pl-px md:grid-cols-3'>
								{tools.map(tool => (
									<div className='-mt-px -ml-px flex min-w-0 flex-col gap-2 border px-4 py-3.5' key={tool.name}>
										<span className='font-mono text-[11px]'>{tool.route}</span>
										<span className='font-heading text-base font-semibold'>{translate(locale, tool.name)}</span>
										<span className='text-[11px] text-muted-foreground'>{translate(locale, tool.description)}</span>
									</div>
								))}
							</div>
						</div>
					))}
				</div>
			</div>
		</Slab>
	</Container>
);
