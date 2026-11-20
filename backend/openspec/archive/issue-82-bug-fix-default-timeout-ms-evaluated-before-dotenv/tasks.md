# Tasks: Fix DEFAULT_TIMEOUT_MS Evaluated Before dotenv Loads

## Source Fix

- [ ] Remove the top-level `const DEFAULT_TIMEOUT_MS` declaration from `src/app/http/httpClient.ts` (lines 15-17)
- [ ] Add a `resolveTimeout(timeoutMs?: number): number` function in `src/app/http/httpClient.ts` that reads `process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` lazily and falls back to `30_000`
- [ ] Update the `getJson` signature in `src/app/http/httpClient.ts` to accept `timeoutMs?: number` (optional, no default) instead of `timeoutMs = DEFAULT_TIMEOUT_MS`
- [ ] Inside `getJson`, resolve the effective timeout via `resolveTimeout(timeoutMs)` and pass `effectiveTimeout` to `req.setTimeout`

## Test Coverage

- [ ] Add a test in `src/app/__tests__/httpClient.test.ts` that sets `process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS = '5000'`, calls `getJson` without an explicit `timeoutMs`, and asserts `req.setTimeout` was called with `5000`
- [ ] Ensure the new test cleans up `process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` after itself (delete or restore in afterEach / inline cleanup)
- [ ] Verify existing test `passes custom timeoutMs to req.setTimeout` still passes after the signature change
- [ ] Verify existing timeout-fires test (`rejects with Upstream timeout error when timeout fires`) still passes

## Verification

- [ ] Run `npm test` — all tests green with no regressions
- [ ] Manually confirm: set `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS=5000` in `.env`, start the server, observe request timeout at 5 s against a slow mock or with a network trace
