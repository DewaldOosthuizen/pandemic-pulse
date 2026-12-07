// Single source of truth for the HTTP listen port.
//
// The envalid schema in backend/src/app/app.ts declares APPSETTING_PORT with
// default 3000, and backend/api/index.ts validates the same contract for Vercel.
// envalid's cleanEnv validates into a new object and does not write the default
// back into process.env, so the port must not be assumed to be present there.
// The previous hard-coded 8080 fallback in server.ts was a second default and
// took precedence whenever the variable was unset: one default avoids that
// ambiguity, and getPort() is the single place the fallback and validation live.
export const PORT_DEFAULT = 3000;

/**
 * Resolves the HTTP listen port from the `APPSETTING_PORT` environment variable.
 *
 * @returns The configured port when the variable holds a valid integer, or
 *   `PORT_DEFAULT` (3000) when the variable is unset or empty.
 * @throws {Error} When the value is not an integer or falls outside the valid
 *   TCP port range of 0-65535.
 */
export function getPort(): number {
  const raw = process.env.APPSETTING_PORT;
  if (raw === undefined || raw === '') {
    return PORT_DEFAULT;
  }
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) {
    throw new Error(`APPSETTING_PORT must be an integer between 0 and 65535, got "${raw}"`);
  }
  return parsed;
}
