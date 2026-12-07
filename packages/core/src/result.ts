import { z } from 'zod';

/** Everything that can cross a package or IPC boundary: plain, serializable data. */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue | undefined };

/** Why a call failed. `validation` is bad input; `internal` is a bug or an unexpected failure. */
export const ERROR_CODES = ['validation', 'internal'] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

/**
 * One reason a call failed. `key` is a stable translation key (the UI translates it, backend code never does), `params`
 * carries its interpolation values, and `detail` is an English description for developers: log it, never show it.
 */
export const issueSchema = z.object({
	detail: z.string(),
	field: z.string().nullable(),
	key: z.string().min(1),
	params: z.record(z.string(), z.union([z.string(), z.number()])),
});
export type Issue = z.output<typeof issueSchema>;

export const domainErrorSchema = z.object({
	code: z.enum(ERROR_CODES),
	issues: z.array(issueSchema).min(1),
});
export type DomainError = z.output<typeof domainErrorSchema>;

/** The outcome of a call that can fail: errors are returned as data, never thrown across a boundary. */
export type Result<T> = { ok: true; value: T } | { ok: false; error: DomainError };

const envelopeSchema = z.discriminatedUnion('ok', [z.object({ ok: z.literal(true), value: z.json() }), z.object({ error: domainErrorSchema, ok: z.literal(false) })]);

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });

type FailOptions = { detail: string; field?: string; params?: Record<string, string | number> };

/** A failed `Result` with a single issue. */
export const fail = (code: ErrorCode, key: string, { detail, field, params }: FailOptions): Result<never> => ({
	error: { code, issues: [{ detail, field: field ?? null, key, params: params ?? {} }] },
	ok: false,
});

/**
 * Validates `input` with a zod schema. A failure lists every issue (never only the first), each keyed
 * `validation.<zod code>`.
 */
export const parseWith = <T extends z.ZodType>(schema: T, input: JsonValue | undefined): Result<z.output<T>> => {
	const parsed = schema.safeParse(input);
	if (parsed.success) return ok(parsed.data);
	return {
		error: {
			code: 'validation',
			issues: parsed.error.issues.map(issue => ({
				detail: issue.message,
				field: issue.path.length === 0 ? null : issue.path.join('.'),
				key: `validation.${issue.code}`,
				params: {},
			})),
		},
		ok: false,
	};
};

/** Checks an answer that crossed IPC: it must be a `Result` whose value matches `valueSchema`. */
export const parseResult = <T extends z.ZodType>(valueSchema: T, answer: JsonValue): Result<z.output<T>> => {
	const envelope = envelopeSchema.safeParse(answer);
	if (!envelope.success) return fail('internal', 'system.invalidAnswer', { detail: `Not a Result: ${z.prettifyError(envelope.error)}` });
	if (!envelope.data.ok) return envelope.data;
	const value = valueSchema.safeParse(envelope.data.value);
	if (!value.success) return fail('internal', 'system.invalidAnswer', { detail: `Invalid value: ${z.prettifyError(value.error)}` });
	return ok(value.data);
};
