# Replace the res.send monkey-patch in analyticsMiddleware (Issue #7)

## Overview

`backend/src/app/middleware/analyticsMiddleware.ts` tracks API requests by swizzling
`res.send` at runtime: it saves the original `res.send`, overrides it, and fires the
Vercel analytics `track()` call from inside the override. That means an event is only
emitted for route handlers that eventually call `res.send(...)`. Responses completed
with `res.end()`, streaming responses, or handlers that exit early (for example an
error handler that never reaches the overridden method) emit no analytics event at
all — `res.json()` was covered only incidentally, because Express delegates it to
`res.send` — and the middleware is hard to unit-test because its behaviour depends on
the overridden function. The fix replaces the monkey-patch with a listener on the
response `finish` event; Express emits `finish` for every response shape and every
final status code, so exactly one analytics event is emitted per completed request
with the real measured duration, and the middleware no longer knows or cares which
response method the handler used.

## Issues

### Issue 1 — Analytics are missed for any response that does not call the overridden `res.send`

**File:** `backend/src/app/middleware/analyticsMiddleware.ts`

**Problem:** The middleware at lines 50-88 saves `res.send` (line 53) and installs a
replacement at line 55. `duration` (line 56) and `statusCode` (line 57) are computed
inside the replacement, and the track call is wrapped in `if (statusCode < 400)`
(line 59), so events are only emitted when the handler's transport lands on the
overridden method. `res.end()`, streams, and error paths that do not run the
overridden `res.send` never produce an event (`res.json()` was tracked only because
Express delegates it to `res.send`), and the `res.send` swizzle is itself
untestable without reimplementing the override inside a test.

**Fix:** Replace the `res.send` swizzle with a single `res.once('finish', ...)`
listener. The listener reads `statusCode` and measures `duration` at the moment the
response completes, so it fires for every transport method and every status code
(2xx, 3xx, 4xx, 5xx). The track call keeps the same payload shape and the same
error-handling discipline, and the middleware stays agnostic of the handler's
response method.

**Before** (`backend/src/app/middleware/analyticsMiddleware.ts`, lines 50-88):

```typescript
export function analyticsMiddleware(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const startTime = Date.now();

  const originalSend = res.send.bind(res);

  res.send = function (body): express.Response {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;

    if (statusCode < 400) {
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
    }

    return originalSend(body);
  };

  next();
}
```

**After** (`backend/src/app/middleware/analyticsMiddleware.ts`, lines 94-143; the rewritten `analyticsMiddleware` function as shipped, including the CORS preflight skip and the pre-`next()` SDK import added during review):

```typescript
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
```

This block is a verbatim copy of the shipped function; update it together with
`backend/src/app/middleware/analyticsMiddleware.ts` so the archived proposal
cannot drift from the implementation again.

The shipped wiring registers this middleware before `express.json()`/`express.urlencoded()` in `server.ts` (lines 123-125) so a body-parser 400 still fires the `finish` listener. The global error handler rewrites that body-parser 400 to a 500, so the status analytics records is the terminal response status.

### Issue 2 — No unit test verifies the finish-based tracker

**File:** `backend/src/app/__tests__/analyticsMiddleware.test.ts` (new file)

**Problem:** There is no test for `analyticsMiddleware`. The current behaviour is
exercised only indirectly through Express' own route and server tests, so the switch
from an overridden `res.send` to a `finish` listener is unverified. The acceptance
criteria require a unit test that proves the tracker fires on the `finish` event with
the correct payload for both success and error responses, without depending on the
overridden `res.send`.

**Fix:** New test file that mocks `@vercel/analytics/server` so `track()` is a jest
spy, registers `analyticsMiddleware` in a minimal Express app, drives a 200-success
route, a 500-error route (handler calls `next(err)` and the app has a matching error
handler), and a `res.json` route with supertest, and asserts that `track()` is called
exactly once per completed request with `endpoint`, `method`, `statusCode` (string)
and `duration` (string) populated. The test observes only the `finish` event and
never touches the overridden `res.send`.

## Acceptance criteria

- AC-1: Analytics events fire for both successful responses (status < 400) and error
  responses (status >= 400), each with the correct measured duration and status code.
- AC-2: The new test drives the middleware only through the response `finish` event and
  does not add or rely on an overridden `res.send`, so a retained monkey-patch would
  fail the suite.
- AC-3: `cd backend && npm run lint` exits 0 (eslint src/**/*.ts).
- AC-4: The rewritten middleware contains no `res.send` monkey-patch or `originalSend`
  reference and is agnostic of the handler's response method.
- AC-5: A tracked analytics event is emitted on a completed request with endpoint, method,
  status code, and duration populated.

## Verification (see tasks.md)

- [ ] A tracked analytics event is emitted on a completed request with endpoint, method,
      status code, and duration populated (AC-5).
- [ ] Analytics events fire for successful responses (status < 400) and error responses
      (status >= 400), each with the correct measured duration (AC-1).
- [ ] The `/end` (`res.status(200).end('ok')`) and `/stream` (`res.write`/`res.end`)
      routes complete without ever calling `res.send`; a retained monkey-patch would emit
      no event for them, and the suite mocks the analytics module instead of overriding
      `res.send` (AC-2). The exported `isAnalyticsServerModule` guard is also
      unit-tested for non-object exports and objects without a callable `track()`.
- [ ] The CORS preflight test registers the middleware before the `cors` middleware, sends
      an `OPTIONS` preflight carrying `Access-Control-Request-Method` and expects no
      `track()` call, then sends a normal request with the same Origin and expects exactly
      one tracked event; a non-OPTIONS request carrying the same header must still be
      tracked (test line 116).
- [ ] The import-timing test loads the middleware freshly with a mock that records when
      the SDK import begins and asserts the import started before the response finished,
      so a cold start cannot lose the event (test line 384).
- [ ] `cd backend && npm run lint` exits 0 (AC-3).
- [ ] The rewritten middleware contains no `res.send` or `originalSend` reference (AC-4).
