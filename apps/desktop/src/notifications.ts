import { Notification } from 'electron';

export type NotificationContent = {
	body: string;
	title: string;
	/** Runs when the user clicks the notification, for example to focus the window. */
	onClick?: () => void;
};

/** Shows a native notification ("compressed", "downloaded"). Returns false where the OS can't show one. */
export const notify = ({ body, onClick, title }: NotificationContent): boolean => {
	if (!Notification.isSupported()) return false;
	const notification = new Notification({ body, title });
	if (onClick !== undefined) notification.on('click', onClick);
	notification.show();
	return true;
};
