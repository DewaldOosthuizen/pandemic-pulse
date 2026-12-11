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
 * Middleware to track API requests as custom events in Vercel Analytics.
 *
 * Tracks every completed response regardless of status code. Rather than
 * swizzling `res.send`, the middleware attaches a one-time `finish` listener
 * to the response. Express emits `finish` for every transport shape — res.send,
 * res.json, res.end, streams — and for every final status code, so exactly one
 * analytics event is emitted per completed request with the real measured
 * duration and status code.
 *
 * Custom events are available for Pro and Enterprise Vercel plans.
 * For free/hobby tiers, the track() calls will be no-ops.
 */
export function analyticsMiddleware(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const startTime = Date.now();

  // Fires once when the response has fully completed. Express emits 'finish' for
  // every transport shape — res.send, res.json, res.end, streams — and for every
  // final status code, so this listener covers every request path without the
  // middleware knowing anything about which method the handler used.
  res.once('finish', () => {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;

    void getAnalyticsTrack()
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
        log.warn(() => `Unexpected analytics bootstrap failure: ${String(err)}`);
      });
  });

  next();
}
