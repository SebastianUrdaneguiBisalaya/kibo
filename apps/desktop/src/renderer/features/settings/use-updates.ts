import type { AppUpdateStatus } from '@kibo/core';
import { useEffect, useState } from 'react';

/** Where the app's update stands, with the ways to check and install. */
export const useUpdates = () => {
	const [status, setStatus] = useState<AppUpdateStatus | null>(null);

	useEffect(() => {
		void window.desktop.updates.status().then(result => result.ok && setStatus(result.value));
		return window.desktop.updates.onStatus(setStatus);
	}, []);

	return {
		check: () => void window.desktop.updates.check(),
		install: () => void window.desktop.updates.install(),
		status,
	};
};
