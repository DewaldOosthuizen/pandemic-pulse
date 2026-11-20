/**
 * @fileoverview Input validation helpers for Express query parameters.
 *
 * All exported validators accept an `unknown` value (as received from
 * `req.query`), sanitise and type-check it, and either return a clean typed
 * value or throw a {@link ValidationError} with a descriptive message.
 * Route handlers should catch ValidationError and respond with HTTP 400.
 */

export const LANGUAGE_ALLOWLIST = ['ar', 'de', 'en', 'es', 'fr', 'he', 'it', 'nl', 'no', 'pt', 'ru', 'sv', 'ud', 'zh'];

export const ACTIVITY_TYPE_ALLOWLIST = [
  'education',
  'recreational',
  'social',
  'diy',
  'charity',
  'cooking',
  'relaxation',
  'music',
  'busywork',
];

const COUNTRY_REGEX = /^[a-zA-Z]{2,50}$/;

function toStringValue(raw: unknown, fallback = ''): string {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw === 'string') return raw;
  if (typeof raw === 'number' || typeof raw === 'boolean') return String(raw);
  return fallback;
}

export function validateCountry(raw: unknown): string {
  const value = toStringValue(raw).trim();
  if (!COUNTRY_REGEX.test(value)) {
    throw new ValidationError(`Invalid country parameter: "${value}"`);
  }
  return value;
}

export function validateDays(raw: unknown, min = 1, max = 3650): number {
  const n = parseInt(toStringValue(raw), 10);
  const rawStr = toStringValue(raw, String(raw));
  if (isNaN(n) || n < min || n > max) {
    throw new ValidationError(`Invalid days parameter: "${rawStr}". Must be an integer between ${min} and ${max}.`);
  }
  return n;
}

export function validateLanguage(raw: unknown): string {
  const value = toStringValue(raw).trim().toLowerCase();
  if (!LANGUAGE_ALLOWLIST.includes(value)) {
    throw new ValidationError(`Unsupported language code: "${value}". Allowed: ${LANGUAGE_ALLOWLIST.join(', ')}.`);
  }
  return value;
}

/**
 * Validates a free-text search keyword for NewsAPI.
 * Returns the trimmed keyword, or an empty string when omitted.
 * Throws {@link ValidationError} when the keyword exceeds `maxLength` characters.
 *
 * @param raw       - Raw value from req.query.
 * @param maxLength - Maximum allowed length (default: 200).
 */
export function validateKeyword(raw: unknown, maxLength = 200): string {
  const value = toStringValue(raw).trim();
  if (value.length > maxLength) {
    throw new ValidationError(`Invalid keyword parameter: exceeds maximum length of ${maxLength} characters.`);
  }
  return value;
}

/**
 * Validates a page number for NewsAPI pagination.
 * Throws {@link ValidationError} for non-numeric input, values below 1, or values above 100.
 * A missing/undefined value defaults to page 1.
 *
 * @param raw - Raw value from req.query.
 */
export function validatePage(raw: unknown): number {
  if (raw === undefined || raw === null || toStringValue(raw).trim() === '') {
    return 1;
  }
  const n = parseInt(toStringValue(raw), 10);
  if (isNaN(n)) {
    throw new ValidationError(`Invalid page parameter: "${toStringValue(raw)}" is not a number.`);
  }
  if (n < 1) {
    throw new ValidationError(`Invalid page parameter: "${n}" is below the minimum value of 1.`);
  }
  if (n > 100) {
    throw new ValidationError(`Invalid page parameter: "${n}" exceeds the maximum value of 100.`);
  }
  return n;
}

export function validateParticipants(raw: unknown, min = 1, max = 8): number {
  const n = parseInt(toStringValue(raw, '1'), 10);
  const rawStr = toStringValue(raw, String(raw));
  if (isNaN(n) || n < min || n > max) {
    throw new ValidationError(
      `Invalid participants parameter: "${rawStr}". Must be an integer between ${min} and ${max}.`
    );
  }
  return n;
}

export function validateActivityType(raw: unknown): string {
  const value = toStringValue(raw).trim().toLowerCase();
  if (!ACTIVITY_TYPE_ALLOWLIST.includes(value)) {
    throw new ValidationError(`Unsupported activity type: "${value}". Allowed: ${ACTIVITY_TYPE_ALLOWLIST.join(', ')}.`);
  }
  return value;
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}
