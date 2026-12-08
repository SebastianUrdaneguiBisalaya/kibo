import type { MessageKey } from '@kibo/i18n';
import { applyTaskEvent, EMPTY_TASK, type TaskView } from '@kibo/tasks';
import { toast } from '@kibo/ui/components/toast';
import { create } from 'zustand';

export type TaskDetails = {
	/** True when the point of the task is a smaller file, so the results show what was saved. */
	compresses: boolean;
	label: MessageKey;
	paths: string[];
};

export type Task = TaskView & {
	/** Null for the moment between the first event and the answer that started it. */
	details: TaskDetails | null;
};

type TasksState = {
	add: (id: string, details: TaskDetails) => void;
	cancel: (id: string) => Promise<void>;
	dismiss: (id: string) => void;
	/** Follows the events of every task; returns a function that stops. */
	listen: () => () => void;
	tasks: Record<string, Task>;
	/** The task whose results are on screen, or null. */
	viewing: string | null;
	view: (id: string | null) => void;
};

const NEW_TASK: Task = { ...EMPTY_TASK, details: null };

/** The tasks started in this window. */
export const useTasks = create<TasksState>()((set, get) => ({
	add: (id, details) => {
		set(state => ({ tasks: { ...state.tasks, [id]: { ...(state.tasks[id] ?? NEW_TASK), details } } }));
		// It stays until the user closes it or is done with its results.
		toast.add({ data: { taskId: id }, id, timeout: 0 });
	},
	cancel: async id => {
		await window.desktop.tasks.cancel(id);
	},
	dismiss: id => {
		if (get().tasks[id] === undefined) return;
		set(state => {
			const { [id]: _dismissed, ...tasks } = state.tasks;
			return { tasks, viewing: state.viewing === id ? null : state.viewing };
		});
		toast.close(id);
	},
	listen: () =>
		window.desktop.tasks.onEvent(event => {
			// A cancelled task has nothing left to show.
			if (event.type === 'finished' && event.status === 'cancelled') return get().dismiss(event.taskId);
			set(state => {
				const task = state.tasks[event.taskId] ?? NEW_TASK;
				const tasks = { ...state.tasks, [event.taskId]: { ...task, ...applyTaskEvent(task, event) } };
				// A task that went well takes the user to its results; a failure is told by its toast.
				return event.type === 'finished' && event.error === null ? { tasks, viewing: event.taskId } : { tasks };
			});
		}),
	tasks: {},
	view: id => set({ viewing: id }),
	viewing: null,
}));
