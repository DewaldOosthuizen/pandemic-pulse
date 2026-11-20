# Tasks: Refactor Duplicated Raw https.request Boilerplate into a Shared HTTP Client Utility

## New Infrastructure

- [ ] Create directory `src/app/http/`
- [ ] Create `src/app/http/httpClient.ts` exporting `HttpResponse<T>` interface and `getJson<T>` function
- [ ] Read `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` env var in `httpClient.ts` as the default timeout, fallback 30 000 ms
- [ ] Apply `req.setTimeout(timeoutMs, () => req.destroy(new Error('Upstream timeout')))` inside `getJson`
- [ ] Attach `req.on('error', reject)` in `getJson` to handle connection-level failures
- [ ] Attach `res.on('error', reject)` in `getJson` to handle response stream errors

## Route Refactors — statsRoutes.ts

- [ ] Convert all four route handlers (`/all`, `/country`, `/historical`, `/continents`) from callback-style to `async/await`
- [ ] Remove `import * as http from 'http'` (no longer needed)
- [ ] Remove `import * as https from 'https'` (no longer needed)
- [ ] Import `getJson` from `../../http/httpClient`
- [ ] Replace raw `https.request` pattern in `/all` handler with `await getJson(...)`
- [ ] Replace raw `https.request` pattern in `/country` handler with `await getJson(...)`
- [ ] Replace raw `https.request` pattern in `/historical` handler with `await getJson(...)`
- [ ] Replace raw `https.request` pattern in `/continents` handler with `await getJson(...)`
- [ ] Change all error responses in statsRoutes.ts from status 500 to 504 (timeout) or 502 (other) using `err.message?.includes('timeout')` check
- [ ] Remove the inline `console.log` call on line 67 (replace with `log.info` or delete)

## Route Refactors — vaccineRoutes.ts

- [ ] Convert `/vaccines` handler from callback-style to `async/await`
- [ ] Remove `responded` flag and `res.headersSent` guards (made redundant by `async/await`)
- [ ] Remove `import * as http from 'http'` (no longer needed)
- [ ] Remove `import * as https from 'https'` (no longer needed)
- [ ] Import `getJson` from `../../http/httpClient`
- [ ] Replace raw `https.request` + manual timeout with `await getJson(...)`
- [ ] Remove local `UPSTREAM_REQUEST_TIMEOUT_MS` constant (default now lives in `httpClient.ts`)

## Route Refactors — newsRoutes.ts

- [ ] Convert `/search` handler from callback-style to `async/await`
- [ ] Remove `responded` flag and `res.headersSent` guards
- [ ] Remove `import * as http from 'http'` (no longer needed)
- [ ] Remove `import * as https from 'https'` (no longer needed)
- [ ] Import `getJson` from `../../http/httpClient`
- [ ] Construct `requestUrl` (with API key) and `safeUrl` (without key) as plain strings before calling `getJson`
- [ ] Pass `requestUrl` to `getJson`; keep `log.info` call with `safeUrl` only
- [ ] Remove local `UPSTREAM_REQUEST_TIMEOUT_MS` constant
- [ ] Retain `response.articles` guard and return 500 on missing articles field (upstream API error, not a network error)

## Route Refactors — quoteRoutes.ts

- [ ] Rename `getAllInspirationalQuotes` to `fetchAndCacheQuotes` and convert to `async` function
- [ ] Remove the optional `res` parameter from `fetchAndCacheQuotes`
- [ ] Remove `import * as http from 'http'` (no longer needed)
- [ ] Remove `import * as https from 'https'` (no longer needed)
- [ ] Import `getJson` from `../../http/httpClient`
- [ ] Replace `https.get` call in `fetchAndCacheQuotes` with `await getJson(...)`
- [ ] Update `/inspirational-quotes` route handler to `async`; `await fetchAndCacheQuotes()` when cache is empty
- [ ] Update `scheduleJob` callback to `async () => { await fetchAndCacheQuotes(); }`

## Route Refactors — activityGeneratorRoutes.ts

- [ ] Convert `/generate` handler from callback-style to `async/await`
- [ ] Remove `import * as http from 'http'` (no longer needed)
- [ ] Remove `import * as https from 'https'` (no longer needed)
- [ ] Import `getJson` from `../../http/httpClient`
- [ ] Replace `options` object and raw `https.request` with a full URL string and `await getJson(...)`
- [ ] Fix bug on line 22: `req.query.language` should be `req.query.type` in the `type` query param append
- [ ] Change error response from 500 to 502/504 using timeout check

## Unit Tests — httpClient.ts

- [ ] Create `src/app/__tests__/httpClient.test.ts`
- [ ] Test: successful response returns `{ statusCode: 200, body: <parsed JSON> }`
- [ ] Test: upstream timeout rejects with `Error('Upstream timeout')`
- [ ] Test: malformed JSON rejects with `Error` containing 'JSON parse error'
- [ ] Test: connection error (req `error` event) rejects the promise
- [ ] Test: response stream error (res `error` event) rejects the promise
- [ ] Test: custom `timeoutMs` parameter is passed to `req.setTimeout`

## Regression — Existing Tests

- [ ] Run `npm test` and confirm all existing tests in `src/app/__tests__/` still pass after each route refactor
- [ ] Update `statsRoutes.test.ts` mock strategy to work with the new `async` handlers
- [ ] Update `vaccineRoutes.test.ts` mock strategy (remove `responded` flag expectations if any)
- [ ] Update `newsRoutes.test.ts` mock strategy
- [ ] Update `quoteRoutes.test.ts` mock strategy (mock `getJson` instead of `https.get`)
- [ ] Update `activityGeneratorRoutes.test.ts` mock strategy

## Verification

- [ ] Confirm zero remaining `https.request` or `https.get` calls in the five route files
- [ ] Confirm all error responses in route files use 502 or 504 (no 500 for upstream failures)
- [ ] Confirm `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` env var still honoured end-to-end
- [ ] Measure net line reduction across the five route files (expect > 80 lines removed)
- [ ] `npm run build` exits with no TypeScript errors
