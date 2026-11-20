# Tasks: Issue #107

## Dependencies

- [ ] Verify `uuid` package is present in package.json; if not, run `npm install uuid` and `npm install --save-dev @types/uuid` (file: `package.json`)

## Middleware

- [ ] Add correlation-ID middleware as the first `app.use()` call inside `initializeMiddleware()` in `src/app/server.ts` (line 62); import `v4 as uuidv4` from `uuid`; read `req.headers['x-request-id']`, fall back to `uuidv4()`; write to `req.headers['x-request-id']`, `res.locals['requestId']`, and `res.setHeader('X-Request-Id', id)`
- [ ] Add `X-Request-Id` to `allowedHeaders` in the CORS options inside `initializeMiddleware()` (file: `src/app/server.ts`, line 75)

## Global Error Handler

- [ ] Read `res.locals['requestId'] ?? 'unknown'` in the global error handler and prefix the `log.error()` call with `[${requestId}]` (file: `src/app/server.ts`, line 92)

## Route Modules — Correlation ID in Logs

- [ ] In `src/app/routes/news/newsRoutes.ts`: read `res.locals['requestId']` at the top of the `/search` handler and prefix the entry `log.info()` (line 53) and both `log.error()` calls (lines 62, 66) with `[${requestId}]`
- [ ] In `src/app/routes/vaccines/vaccineRoutes.ts`: read `res.locals['requestId']` in each handler and prefix entry and error `log` calls with `[${requestId}]`
- [ ] In `src/app/routes/stats/statsRoutes.ts`: read `res.locals['requestId']` in each handler and prefix entry and error `log` calls with `[${requestId}]`
- [ ] In `src/app/routes/quotes/quoteRoutes.ts`: read `res.locals['requestId']` in each handler and prefix entry and error `log` calls with `[${requestId}]`
- [ ] In `src/app/routes/activities/activityRoutes.ts`: read `res.locals['requestId']` in each handler and prefix entry and error `log` calls with `[${requestId}]`

## Tests

- [ ] Add unit test asserting that a response to any route includes the `X-Request-Id` header (file: new test file under `src/tests/` or existing route test)
- [ ] Add unit test asserting that a client-supplied `X-Request-Id` request header is echoed back unchanged in the response
- [ ] Verify `npm test` passes with no regressions

## Documentation

- [ ] Add a "Request Tracing" section to `README.md` documenting the `X-Request-Id` header: purpose, UUID v4 default, client-supplied passthrough, and Azure log filtering guidance
