export class ApiError extends Error {
  details?: string;
  code?: string;
  constructor(message: string, opts: { details?: string; code?: string } = {}) {
    super(message);
    this.name = 'ApiError';
    this.details = opts.details;
    this.code = opts.code;
  }
}

/**
 * The ONE way to render an API error. Always surfaces `message` AND `details`.
 */
export function getApiErrorText(err: unknown): string {
  if (err instanceof ApiError) {
    return err.details ? `${err.message} — ${err.details}` : err.message;
  }
  if (err && typeof err === 'object') {
    const e = err as { message?: unknown; details?: unknown };
    const message = typeof e.message === 'string' ? e.message : 'Something went wrong';
    const details = typeof e.details === 'string' ? e.details : undefined;
    return details ? `${message} — ${details}` : message;
  }
  return 'Something went wrong';
}
