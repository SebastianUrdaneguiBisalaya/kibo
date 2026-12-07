import { acceptsFiles } from '@kibo/core';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useFiles } from '../../shared/stores/files-store';
import { TOOL_GROUPS, TOOLS, type Tool } from './tools';
import { useAddFiles } from './use-add-files';

type ToolGridProps = {
	onSelect: (id: Tool['id']) => void;
	selected: Tool['id'] | null;
};

/**
 * The tools, grouped by what they work on, each group in a hairline grid. With no files each one asks for its own kind; with files only the ones that work with
 * all of them stay enabled, and the selected one is filled in.
 */
export const ToolGrid = ({ onSelect, selected }: ToolGridProps) => {
	const files = useFiles(state => state.files);
	const { pick } = useAddFiles();
	const t = useTranslate();
	const paths = files.map(file => file.path);

	return (
		<div className='flex flex-col gap-6'>
			{TOOL_GROUPS.map(group => (
				<section className='flex flex-col gap-3' key={group}>
					<h2 className='text-xs font-semibold tracking-widest text-muted-foreground uppercase'>{t(`groups.${group}`)}</h2>
					<div className='grid grid-cols-3 border-t border-l border-t-foreground'>
						{TOOLS.filter(tool => tool.group === group).map(tool => {
							const picked = paths.length > 0;
							const fits = picked && acceptsFiles(tool, paths);
							return (
								<button
									aria-pressed={picked ? tool.id === selected : undefined}
									className={`flex h-28 flex-col justify-between border-r border-b px-5 py-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:text-muted-foreground disabled:opacity-60 ${tool.id === selected ? 'bg-primary text-primary-foreground' : 'enabled:hover:bg-muted'}`}
									disabled={picked && !fits}
									key={tool.id}
									onClick={() => {
										// Remembered before asking for files, so it is already chosen when they arrive.
										onSelect(tool.id);
										if (!picked) void pick([tool]);
									}}
									type='button'
								>
									<span className='font-mono text-xs'>{tool.route}</span>
									<span className='flex flex-col gap-1'>
										<span className='font-heading text-xl font-medium tracking-tight'>{t(tool.name)}</span>
										<span className='text-xs opacity-70'>{t(tool.description)}</span>
									</span>
								</button>
							);
						})}
					</div>
				</section>
			))}
		</div>
	);
};
