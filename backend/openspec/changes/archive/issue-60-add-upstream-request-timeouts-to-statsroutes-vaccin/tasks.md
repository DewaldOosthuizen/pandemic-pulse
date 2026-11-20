# Tasks: Add Upstream Request Timeouts to statsRoutes, quoteRoutes, and activityGeneratorRoutes

## Source Changes — statsRoutes.ts

- [ ] Add `UPSTREAM_REQUEST_TIMEOUT_MS` constant (line 13, same pattern as newsRoutes/vaccineRoutes)
      (file: `src/app/routes/stats/statsRoutes.ts`)
- [ ] Refactor `/all` handler: capture `upstreamReq`, add `responded` flag, guard all
      `res.send` calls with `!responded && !res.headersSent`
      (file: `src/app/routes/stats/statsRoutes.ts`, lines 34-57)
- [ ] Add `upstreamReq.setTimeout(UPSTREAM_REQUEST_TIMEOUT_MS, ...)` to `/all` — destroy
      request and return HTTP 504 on timeout
      (file: `src/app/routes/stats/statsRoutes.ts`)
- [ ] Add `upstreamReq.on('error', ...)` to `/all` — return 504 on timeout error, 502 otherwise
      (file: `src/app/routes/stats/statsRoutes.ts`)
- [ ] Apply same four steps (capture, responded flag, setTimeout, on-error) to `/country`
      (file: `src/app/routes/stats/statsRoutes.ts`, lines 66-91)
- [ ] Apply same four steps to `/historical`
      (file: `src/app/routes/stats/statsRoutes.ts`, lines 101-122)
- [ ] Apply same four steps to `/continents`
      (file: `src/app/routes/stats/statsRoutes.ts`, lines 130-151)

## Source Changes — quoteRoutes.ts

- [ ] Add `UPSTREAM_REQUEST_TIMEOUT_MS` constant at module level
      (file: `src/app/routes/quotes/quoteRoutes.ts`)
- [ ] Replace `https.get(...)` in `getAllInspirationalQuotes` with `https.request(...)` so
      the request object is captured before `.end()` is called
      (file: `src/app/routes/quotes/quoteRoutes.ts`, line 30)
- [ ] Add `responded` flag to `getAllInspirationalQuotes`, guard all `res.send` calls
      (file: `src/app/routes/quotes/quoteRoutes.ts`)
- [ ] Add `upstreamReq.setTimeout(UPSTREAM_REQUEST_TIMEOUT_MS, ...)` — destroy and return
      504 when `res` is provided; log-only when called from the scheduler (res is undefined)
      (file: `src/app/routes/quotes/quoteRoutes.ts`)
- [ ] Add `upstreamReq.on('error', ...)` — 504 on timeout, 502 on other errors
      (file: `src/app/routes/quotes/quoteRoutes.ts`)
- [ ] Move `r.on('error', ...)` inside the response callback so response-stream errors are
      also handled, returning 502
      (file: `src/app/routes/quotes/quoteRoutes.ts`)

## Source Changes — activityGeneratorRoutes.ts

- [ ] Add `UPSTREAM_REQUEST_TIMEOUT_MS` constant at module level
      (file: `src/app/routes/activityGenerator/activityGeneratorRoutes.ts`)
- [ ] Capture return value of `https.request(options, ...)` into `upstreamReq` (remove
      inline `.end()` chain)
      (file: `src/app/routes/activityGenerator/activityGeneratorRoutes.ts`, line 32)
- [ ] Add `responded` flag, guard all `res.send` calls
      (file: `src/app/routes/activityGenerator/activityGeneratorRoutes.ts`)
- [ ] Add `upstreamReq.setTimeout(UPSTREAM_REQUEST_TIMEOUT_MS, ...)` — destroy and return 504
      (file: `src/app/routes/activityGenerator/activityGeneratorRoutes.ts`)
- [ ] Add `upstreamReq.on('error', ...)` — 504 on timeout, 502 on other errors
      (file: `src/app/routes/activityGenerator/activityGeneratorRoutes.ts`)
- [ ] Call `upstreamReq.end()` explicitly after guards are registered
      (file: `src/app/routes/activityGenerator/activityGeneratorRoutes.ts`)

## Documentation

- [ ] Update `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` row in README `.env` table to state
      it applies to all upstream routes (news, stats, vaccine, quotes, activity)
      (file: `README.md`, line 78)

## Tests — statsRoutes.test.ts

- [ ] Expand `makeUpstreamMock` to accept `MockOpts` interface with `timeoutImmediate` and
      `reqError` fields, matching the pattern in `vaccineRoutes.test.ts`
      (file: `src/app/__tests__/statsRoutes.test.ts`, lines 13-37)
- [ ] Add `mockReq.setTimeout` stub that fires callback immediately when `timeoutImmediate: true`
      (file: `src/app/__tests__/statsRoutes.test.ts`)
- [ ] Add test: `GET /stats/all` returns 504 when `timeoutImmediate: true`
      (file: `src/app/__tests__/statsRoutes.test.ts`)
- [ ] Add test: `GET /stats/all` returns 502 when `reqError: new Error('connection refused')`
      (file: `src/app/__tests__/statsRoutes.test.ts`)
- [ ] Add test: `GET /stats/country` returns 504 on timeout
      (file: `src/app/__tests__/statsRoutes.test.ts`)
- [ ] Add test: `GET /stats/country` returns 502 on connection error
      (file: `src/app/__tests__/statsRoutes.test.ts`)
- [ ] Add test: `GET /stats/historical` returns 504 on timeout
      (file: `src/app/__tests__/statsRoutes.test.ts`)
- [ ] Add test: `GET /stats/historical` returns 502 on connection error
      (file: `src/app/__tests__/statsRoutes.test.ts`)
- [ ] Add test: `GET /stats/continents` returns 504 on timeout
      (file: `src/app/__tests__/statsRoutes.test.ts`)
- [ ] Add test: `GET /stats/continents` returns 502 on connection error
      (file: `src/app/__tests__/statsRoutes.test.ts`)

## Tests — quoteRoutes.test.ts

- [ ] Replace `https.get` mock pattern with `https.request` mock to match the refactored source
      (file: `src/app/__tests__/quoteRoutes.test.ts`)
- [ ] Add `MockOpts` interface with `timeoutImmediate` and `reqError` fields
      (file: `src/app/__tests__/quoteRoutes.test.ts`)
- [ ] Add `mockReq.setTimeout` stub that fires callback immediately when `timeoutImmediate: true`
      (file: `src/app/__tests__/quoteRoutes.test.ts`)
- [ ] Add test: `GET /quotes/inspirational-quotes` returns 504 when upstream stalls
      (file: `src/app/__tests__/quoteRoutes.test.ts`)
- [ ] Add test: `GET /quotes/inspirational-quotes` returns 502 when upstream emits connection error
      (file: `src/app/__tests__/quoteRoutes.test.ts`)
- [ ] Add test: does not double-send when end and error both fire
      (file: `src/app/__tests__/quoteRoutes.test.ts`)

## Tests — activityGeneratorRoutes.test.ts

- [ ] Expand `makeUpstreamMock` (or equivalent helper) with `MockOpts` including
      `timeoutImmediate` and `reqError`
      (file: `src/app/__tests__/activityGeneratorRoutes.test.ts`)
- [ ] Add `mockReq.setTimeout` stub that fires callback immediately when `timeoutImmediate: true`
      (file: `src/app/__tests__/activityGeneratorRoutes.test.ts`)
- [ ] Add test: `GET /activity/generate` returns 504 when upstream stalls
      (file: `src/app/__tests__/activityGeneratorRoutes.test.ts`)
- [ ] Add test: `GET /activity/generate` returns 502 when upstream emits connection error
      (file: `src/app/__tests__/activityGeneratorRoutes.test.ts`)
- [ ] Add test: does not double-send when end and error both fire
      (file: `src/app/__tests__/activityGeneratorRoutes.test.ts`)

## Verification

- [ ] Run `npm test` — all pre-existing tests still pass
- [ ] All new 504/502 tests pass
- [ ] `tsc --noEmit` reports zero type errors
