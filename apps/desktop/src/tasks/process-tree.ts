// A task can start programs of its own (LibreOffice). Stopping its worker would leave them running, so they go first.
import { execFileSync } from 'node:child_process';

// Every descendant of `pid`, from the `ps` listing of macOS.
const descendants = (pid: number): number[] => {
	const rows = execFileSync('ps', ['-A', '-o', 'pid=,ppid='], { encoding: 'utf8' })
		.split('\n')
		.map(line => line.trim().split(/\s+/).map(Number));
	const find = (parent: number): number[] => rows.flatMap(([child, ppid]) => (child !== undefined && ppid === parent ? [child, ...find(child)] : []));
	return find(pid);
};

/** Kills the programs started by the process `pid`; on Windows the process itself too. Synchronous, so it also works while the app quits. */
export const killChildren = (pid: number): void => {
	try {
		if (process.platform === 'win32') {
			execFileSync('taskkill', ['/pid', String(pid), '/t', '/f'], { stdio: 'ignore', windowsHide: true });
			return;
		}
		for (const child of descendants(pid)) process.kill(child, 'SIGKILL');
	} catch {
		// The processes already ended.
	}
};
