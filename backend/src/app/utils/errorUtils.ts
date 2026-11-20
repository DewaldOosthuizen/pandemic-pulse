/**
 * Safely extracts a message string from an unknown caught value.
 * Returns the error's .message when available, otherwise converts to string.
 */
export function toErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

/**
 * Determines an HTTP status code from an upstream error.
 * Returns 504 for timeout errors, 502 for all other upstream failures.
 */
export function upstreamStatus(err: unknown): 502 | 504 {
  return toErrorMessage(err).includes('timeout') ? 504 : 502;
}
