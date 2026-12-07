export { acceptsFiles, type FileRule } from './accepts-files';
export { APP_UPDATE_STATES, type AppUpdateState, type AppUpdateStatus, appUpdateStatusSchema, compareVersions, isNewerVersion } from './app-update';
export {
	type DomainError,
	domainErrorSchema,
	ERROR_CODES,
	type ErrorCode,
	fail,
	type Issue,
	issueSchema,
	type JsonValue,
	ok,
	parseResult,
	parseWith,
	type Result,
} from './result';
