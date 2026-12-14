/**
 * @fileoverview Analytics middleware for tracking API requests with Vercel Web Analytics.
 * Uses server-side custom events to track API endpoint usage.
 */

import express from 'express';
import { getLogger } from '../config/loggerConfig';

const log = getLogger('analyticsMiddleware');

type AnalyticsTrack = (eventName: string, properties: Record<string, string>) => Promise<unknown>;
type AnalyticsServerModule = { track: AnalyticsTrack };

let analyticsTrackPromise: Promise<AnalyticsTrack | null> | null = null;

/**
 * Type-guards a dynamically imported Vercel analytics module.
 *
 * Returns false for null, non-object values, and objects that do not expose a
 * callable `track` export, so a malformed SDK module disables analytics instead
 * of throwing when the middleware calls it.
 */
export function isAnalyticsServerModule(module: unknown): module is AnalyticsServerModule {
  if (typeof module !== 'object' || module === null) {
    return false;
  }

  const maybeTrack = (module as { track?: unknown }).track;
  return typeof maybeTrack === 'function';
}

async function getAnalyticsTrack(): Promise<AnalyticsTrack | null> {
  analyticsTrackPromise ??= import('@vercel/analytics/server')
    .then((module) => {
      if (isAnalyticsServerModule(module)) {
        return module.track;
      }

      log.warn(() => 'Vercel analytics module loaded without a track() export; analytics disabled');
      return null;
    })
    .catch((err: unknown) => {
      log.warn(() => `Vercel analytics SDK unavailable; analytics disabled: ${String(err)}`);
      return null;
    });

  return analyticsTrackPromise;
}

/**
 * Whether a request is a CORS preflight rather than an API call.
 *
 * Preflights are OPTIONS requests carrying Access-Control-Request-Method and
 * are answered by the CORS middleware with a 204, so they should not be counted
 * as API requests. The header is client-supplied, so the method must also be
 * OPTIONS: a normal request carrying the header is still an API call and must
 * be tracked.
 */
function isCorsPreflight(req: express.Request): boolean {
  if (req.method !== 'OPTIONS') {
    return false;
  }

  const requestMethod = req.headers['access-control-request-method'];
  return Array.isArray(requestMethod) ? requestMethod.length > 0 : requestMethod !== undefined;
}

/**
 * Middleware to track API requests as custom events in Vercel Analytics.
 *
 * Tracks every completed response regardless of status code. Rather than
 * swizzling `res.send`, the middleware attaches a one-time `finish` listener
 * to the response. Express emits `finish` for every transport shape — res.send,
 * res.json, res.end, streams — and for every final status code, so exactly one
 * analytics event is emitted per completed request with the real measured
 * duration and status code.
 *
 * The SDK import is started before the handler runs so a cold instance cannot
 * lose the event when the response finishes before the import resolves; the
 * cached promise is reused by the finish listener, which supplies only the
 * measured status and duration.
 *
 * Custom events are available for Pro and Enterprise Vercel plans.
 * For free/hobby tiers, the track() calls will be no-ops.
 *
 * CORS preflight requests (OPTIONS carrying Access-Control-Request-Method) are
 * excluded at registration: the CORS middleware answers those itself with a
 * 204, and counting them as API requests would inflate the metric with browser
 * handshakes.
 *
 * Register this before the body parsers in server.ts so a body-parser 400
 * (malformed JSON/form body) still reaches the 'finish' listener and is tracked.
 */
export function analyticsMiddleware(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const startTime = Date.now();
  const isPreflight = isCorsPreflight(req);

  // Preflights are browser handshakes rather than API calls; skip them so the
  // "API Request" metric reflects real traffic.
  if (isPreflight) {
    next();
    return;
  }

  // Start the SDK import before next() so a cold start has time to complete
  // before the response finishes. The promise is cached, and the finish
  // listener below only adds the measured status and duration.
  const trackPromise = getAnalyticsTrack();

  // Fires once when the response has fully completed. Express emits 'finish' for
  // every transport shape — res.send, res.json, res.end, streams — and for every
  // final status code, so this listener covers every request path without the
  // middleware knowing anything about which method the handler used.
  res.once('finish', () => {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;

    void trackPromise
      .then((track) => {
        if (!track) {
          return;
        }

        return track('API Request', {
          endpoint: req.path,
          method: req.method,
          statusCode: statusCode.toString(),
          duration: duration.toString(),
        })
          .then(() => {
            log.debug(() => `Tracked analytics event: ${req.method} ${req.path} (${statusCode}) - ${duration}ms`);
          })
          .catch((err: unknown) => {
            log.warn(() => `Failed to track analytics: ${String(err)}`);
          });
      })
      .catch((err: unknown) => {
        log.warn(() => `Unexpected analytics tracking failure: ${String(err)}`);
      });
  });

  next();
}
