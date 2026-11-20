/**
 * @fileoverview Shared HTTP client utility for outbound JSON requests.
 * Centralises chunk-accumulation, JSON parsing, timeout, and error semantics
 * so every route handler can use a single await instead of repeating
 * the https.request boilerplate.
 */

import https from 'https';

const DEFAULT_USER_AGENT = 'covid19-hub-backend/1.0';

export interface HttpResponse<T> {
  statusCode: number;
  body: T;
}

export class UpstreamHttpError extends Error {
  public readonly statusCode: number;
  public readonly responseBody: string;

  constructor(statusCode: number, responseBody: string) {
    const suffix = responseBody ? `: ${responseBody}` : '';
    super(`Upstream HTTP ${statusCode}${suffix}`);
    this.name = 'UpstreamHttpError';
    this.statusCode = statusCode;
    this.responseBody = responseBody;
  }
}

/**
 * Lazily resolves the effective timeout.  If an explicit value is provided it
 * is used as-is.  Otherwise the env var is read at call-time (after dotenv has
 * had a chance to load) so that APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS is
 * always honoured.
 */
function resolveTimeout(timeoutMs?: number): number {
  if (timeoutMs !== undefined) return timeoutMs;
  return Number(process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS ?? 30_000);
}

function buildRequestHeaders(): Record<string, string> {
  return {
    Accept: 'application/json',
    'User-Agent': DEFAULT_USER_AGENT,
  };
}

/**
 * Perform a GET request to the given URL and resolve with the parsed JSON body.
 * Rejects with:
 *  - Error('Upstream timeout') when the request stalls past timeoutMs
 *  - Error('JSON parse error: ...') when the response body is not valid JSON
 *  - The raw Error for connection-level or response-stream failures
 */
export function getJson<T>(url: string, timeoutMs?: number): Promise<HttpResponse<T>> {
  const effectiveTimeout = resolveTimeout(timeoutMs);
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: buildRequestHeaders() }, (res) => {
      let raw = '';
      res.on('data', (chunk: string) => (raw += chunk));
      res.on('end', () => {
        const statusCode = res.statusCode ?? 200;
        if (statusCode < 200 || statusCode >= 300) {
          reject(new UpstreamHttpError(statusCode, raw));
          return;
        }

        try {
          const body = JSON.parse(raw) as T;
          resolve({ statusCode, body });
        } catch (e) {
          reject(new Error(`JSON parse error: ${String(e)}`));
        }
      });
      res.on('error', reject);
    });
    req.setTimeout(effectiveTimeout, () => req.destroy(new Error('Upstream timeout')));
    req.on('error', reject);
  });
}
