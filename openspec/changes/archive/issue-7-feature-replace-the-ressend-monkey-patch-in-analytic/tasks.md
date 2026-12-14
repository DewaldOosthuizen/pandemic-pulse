# Tasks: Issue #7

## Middleware rewrite — backend/src/app/middleware/analyticsMiddleware.ts

- [ ] Replace the `res.send` swizzle (lines 50-88) with a `res.once('finish', ...)`
      listener, and move `const duration = Date.now() - startTime` and `const
      statusCode = res.statusCode` inside the listener so the values are measured at
      the true end of the response.
- [ ] Remove the `if (statusCode < 400)` guard (line 59) so the tracker fires for both
      successful responses (status < 400) and error responses (status >= 400), each
      with the correct measured duration (AC-1).
- [ ] Keep the existing contract: dynamic import of `@vercel/analytics/server`,
      `track('API Request', { endpoint, method, statusCode, duration })` payload,
      debug log on success, warn log on failure, and `void` on the outer promise chain
      (no-floating-promises rule).
- [ ] Confirm the rewritten middleware no longer references `res.send` or
      `originalSend` — the monkey-patch is gone and the middleware is agnostic of the
      handler's response method (AC-4).
- [ ] `cd backend && npm run lint` exits 0 (eslint src/**/*.ts) (AC-3).

## Unit test — backend/src/app/__tests__/analyticsMiddleware.test.ts (new file)

- [ ] Mock `@vercel/analytics/server` so `track()` is a jest spy; register
      `analyticsMiddleware` in a minimal Express app with a 200-success route, a 500-
      error route (handler calls `next(err)` and the app has a matching error
      handler), and a `res.json` route (AC-1).
- [ ] Drive each route with supertest and assert that `track()` is called exactly
      once per completed request with `endpoint`, `method`, `statusCode` and
      `duration` populated as strings, for both the success (200) and the error (500)
      case (AC-1, AC-5).
- [ ] The test must observe the tracker only through the response `finish` event and
      must not add or rely on an overridden `res.send` function (AC-2). It also
      unit-tests the exported `isAnalyticsServerModule` guard for non-object exports
      and objects without a callable `track()`.

## Verification

- [ ] All existing and new tests pass locally: `cd backend && npm test` exits 0 and
      the jest coverage thresholds (lines/branches/statements 80%) remain met.
- [ ] All existing and new lint checks pass locally: `cd backend && npm run lint`
      exits 0, and `make ci` passes for the backend.
