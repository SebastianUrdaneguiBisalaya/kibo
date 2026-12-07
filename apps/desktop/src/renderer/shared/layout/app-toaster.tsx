import { Spinner } from '@kibo/ui/components/spinner';
import { Toast, ToastClose, ToastContent, ToastDescription, ToastPortal, ToastProvider, ToastTitle, ToastViewport, toast, useToastManager } from '@kibo/ui/components/toast';
import { CheckIcon, TriangleAlertIcon } from 'lucide-react';
import { TaskToast } from '../../features/tasks/task-toast';
import { useTranslate } from '../hooks/use-translate';

/** A task's toast carries its id; the rest are plain notices. */
type ToastData = { taskId?: string };

const ICONS: Record<string, React.ReactNode> = {
	error: <TriangleAlertIcon className='size-4 shrink-0 text-destructive' />,
	loading: <Spinner className='shrink-0' />,
	success: <CheckIcon className='size-4 shrink-0' />,
};

const ToastList = () => {
	const { toasts } = useToastManager<ToastData>();
	const t = useTranslate();

	return toasts.map(item => {
		const taskId = item.data?.taskId;
		return (
			// A running task cannot be swiped away: its toast is where it is cancelled.
			<Toast className='border-foreground' key={item.id} swipeDirection={taskId === undefined ? ['down', 'right'] : []} toast={item}>
				{taskId === undefined ? (
					<ToastContent>
						{ICONS[item.type ?? '']}
						<div className='flex min-w-0 flex-1 flex-col gap-1'>
							<ToastTitle className='truncate' />
							<ToastDescription />
						</div>
						<ToastClose aria-label={t('shared.close')} />
					</ToastContent>
				) : (
					<ToastContent className='block p-0'>
						<TaskToast id={taskId} />
					</ToastContent>
				)}
			</Toast>
		);
	});
};

/** Where every toast appears: above the settings button, and above dialogs. */
export const AppToaster = () => (
	<ToastProvider limit={5} toastManager={toast}>
		<ToastPortal>
			<ToastViewport className='bottom-20 z-60 sm:right-6'>
				<ToastList />
			</ToastViewport>
		</ToastPortal>
	</ToastProvider>
);
