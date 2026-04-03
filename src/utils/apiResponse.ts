export interface ApiEnvelope<T, M = Record<string, unknown> | null> {
  data: T | null;
  meta: M | null;
  error: {
    code: string;
    message: string;
    details?: unknown;
  } | null;
}

export const successResponse = <T, M = Record<string, unknown> | null>(
  data: T,
  meta: M | null = null
): ApiEnvelope<T, M> => ({
  data,
  meta,
  error: null
});

export const errorResponse = (
  code: string,
  message: string,
  details?: unknown
): ApiEnvelope<null> => ({
  data: null,
  meta: null,
  error: {
    code,
    message,
    ...(details === undefined ? {} : { details })
  }
});
