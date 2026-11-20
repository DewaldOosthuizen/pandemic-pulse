# Fix DEFAULT_TIMEOUT_MS Evaluated Before dotenv Loads

## Overview

`httpClient.ts` resolves `DEFAULT_TIMEOUT_MS` at module-load time via a top-level
`const`. Because Node.js fully resolves module imports before `dotenv.config()` is
called in `server.ts`, `process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` is always
`undefined` at that point. The timeout therefore hard-codes to 30,000 ms regardless of
what operators configure in `.env` or Azure App Settings, silently ignoring the
documented knob. Operators who need to tighten the timeout for SLA purposes (e.g. 5 s)
or loosen it for slow upstream APIs get no effect without redeploying a code change.

## Issues

### Issue 1 — Top-level const reads env var before dotenv is loaded

**File:** `src/app/http/httpClient.ts` (lines 15-17)

**Problem:** The constant is evaluated once when the module is first imported — before
`dotenv.config()` runs in `server.ts`. `process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS`
is therefore always `undefined` at evaluation time and the fallback value `30000` is
always used.

**Fix:**

```typescript
// Before (lines 15-17)
const DEFAULT_TIMEOUT_MS = Number(
  process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS || 30_000
);

// After — remove the top-level const entirely and replace with a lazy resolver
function resolveTimeout(timeoutMs?: number): number {
  if (timeoutMs !== undefined) return timeoutMs;
  return Number(process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS || 30_000);
}
```

### Issue 2 — getJson signature uses the stale constant as a default parameter

**File:** `src/app/http/httpClient.ts` (line 26)

**Problem:** The function signature `getJson<T>(url: string, timeoutMs = DEFAULT_TIMEOUT_MS)`
bakes the stale value into the default at definition time. Even after dotenv loads, the
default cannot change because JavaScript default parameter values are also evaluated
once at parse time.

**Fix:**

```typescript
// Before (line 26)
export function getJson<T>(url: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<HttpResponse<T>> {
  return new Promise((resolve, reject) => {
    // ...
    req.setTimeout(timeoutMs, () => req.destroy(new Error('Upstream timeout')));

// After — make timeoutMs optional and delegate to the lazy resolver
export function getJson<T>(url: string, timeoutMs?: number): Promise<HttpResponse<T>> {
  const effectiveTimeout = resolveTimeout(timeoutMs);
  return new Promise((resolve, reject) => {
    // ...
    req.setTimeout(effectiveTimeout, () => req.destroy(new Error('Upstream timeout')));
```

### Issue 3 — No test covering env-var-driven timeout

**File:** `src/app/__tests__/httpClient.test.ts`

**Problem:** The existing test suite exercises explicit `timeoutMs` arguments and
connection-level errors but does not verify that setting
`APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` in `process.env` is actually picked up when
no explicit argument is passed. Without this test the regression can silently
re-appear.

**Fix:** Add a test that sets `process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS`
before calling `getJson` without an explicit `timeoutMs`, then asserts that
`req.setTimeout` received the configured value:

```typescript
it('reads timeout from APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS when no explicit timeoutMs is given', async () => {
  process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS = '5000';
  const payload = { ok: true };
  const { mockReq } = makeHttpsMock({ dataChunks: [JSON.stringify(payload)] });
  await getJson('https://example.com/api');
  expect(mockReq.setTimeout).toHaveBeenCalledWith(5000, expect.any(Function));
  delete process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS;
});
```
