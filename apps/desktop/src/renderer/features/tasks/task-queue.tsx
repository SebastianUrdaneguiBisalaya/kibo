import { TaskCard } from './task-card';
import { useTasks } from './tasks-store';

/** The tasks, stacked at the bottom right above the settings button. */
export const TaskQueue = () => {
	const tasks = useTasks(state => state.tasks);

	return (
		<ul aria-live='polite' className='fixed right-6 bottom-20 z-40 flex max-h-[70vh] w-80 flex-col gap-3 overflow-y-auto'>
			{Object.entries(tasks).map(([id, task]) => (
				<TaskCard id={id} key={id} task={task} />
			))}
		</ul>
	);
};
