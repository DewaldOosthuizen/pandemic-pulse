import { getLogger } from '../config/loggerConfig';
import { ApiResponse } from '../types/apiResponse';

const log = getLogger('resourceResponseHandling');

/**
 * Centralised response helpers used by all route handlers.
 *
 * Every endpoint returns a consistent envelope:
 *   Success: `{ status: 200, message, payload }`
 *   Failure: `{ status: <httpStatus>, message, error: true }`
 *
 * When `APPSETTING_DEBUG` is set the full payload / error detail is logged;
 * otherwise only a short summary is written to the log.
 */
export class ResourceHandler {
  /**
   * Build and log an error response envelope.
   *
   * @param apiMessage - Human-readable description of what failed.
   * @param error      - The caught error value (type `unknown`).
   * @param httpStatus - HTTP status code to include in the envelope (default 500).
   */
  public static returnError(apiMessage: string, error: unknown, httpStatus: number = 500): ApiResponse<never> {
    if (process.env.APPSETTING_DEBUG) {
      log.error(() => `Following error occurred during request -> ${apiMessage}`, error);
    } else {
      log.error(() => `Following error occurred during request`, error);
    }
    return { status: httpStatus, message: apiMessage, error: true };
  }

  /**
   * Build and log a success response envelope.
   *
   * @param apiMessage - Human-readable description of the outcome.
   * @param response   - The payload to include in the envelope.
   */
  public static returnSuccess<T>(apiMessage: string, response: T): ApiResponse<T> {
    if (process.env.APPSETTING_DEBUG) {
      log.info(() => `Request response -> ${apiMessage}: ${JSON.stringify(response)}`);
    } else {
      log.info(() => `Request response: ${apiMessage}`);
    }
    return { status: 200, message: apiMessage, payload: response };
  }
}
