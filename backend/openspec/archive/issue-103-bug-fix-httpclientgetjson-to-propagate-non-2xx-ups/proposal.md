# Proposal: Fix httpClient.getJson to propagate non-2xx upstream HTTP status codes as errors

## Overview

`getJson` in `src/app/http/httpClient.ts` currently resolves its promise for any HTTP response,
regardless of status code. When an upstream API returns a 401, 429, or 500, the function resolves
successfully with whatever body was returned, causing route handlers to destructure a typed payload
from an error envelope — silently producing malformed data or crashing with a misleading JSON parse
error. The fix is to inspect `res.statusCode` inside the `res.on('end')` handler and reject with
`Error('Upstream HTTP <N>')` for any non-2xx status code. The existing `upstreamStatus()` helper
in `src/app/utils/errorUtils.ts` already maps these error codes to correct 502/504 HTTP responses,
so no route-handler changes are required — the fix is entirely contained within `httpClient.ts` and
its test file.

## Issues

### Issue 1

**File:** `src/app/http/httpClient.ts`

**Problem:** Line 41 resolves the promise unconditionally after successfully parsing JSON, even
when `res.statusCode` indicates a non-2xx upstream error (e.g. 401 Unauthorized, 429 Too Many
Requests, 500 Internal Server Error). A 429 from NewsAPI or a 500 from disease.sh will resolve
with the error envelope as though it were a valid typed response, causing downstream destructuring
of the wrong shape.

**Fix:** Inside `res.on('end', ...)`, after parsing the JSON body, read `res.statusCode`. If it
falls outside the 200–299 range, call `reject(new Error('Upstream HTTP <statusCode>'))` instead
of `resolve(...)`. The resolve path is only reached for 2xx responses.

Before:
```typescript
res.on('end', () => {
  try {
    resolve({ statusCode: res.statusCode ?? 200, body: JSON.parse(raw) as T });
  } catch (e) {
    reject(new Error(`JSON parse error: ${String(e)}`));
  }
});
```

After:
```typescript
res.on('end', () => {
  try {
    const body = JSON.parse(raw) as T;
    const statusCode = res.statusCode ?? 200;
    if (statusCode < 200 || statusCode >= 300) {
      reject(new Error(`Upstream HTTP ${statusCode}`));
    } else {
      resolve({ statusCode, body });
    }
  } catch (e) {
    reject(new Error(`JSON parse error: ${String(e)}`));
  }
});
```

### Issue 2

**File:** `src/app/http/httpClient.test.ts` (new file)

**Problem:** No unit tests exist that exercise non-2xx upstream responses through `getJson`.
Without these, a regression in the resolve/reject logic would go undetected.

**Fix:** Add unit tests covering the following cases:
- 2xx response resolves with `{ statusCode, body }`.
- 401 response rejects with `Error('Upstream HTTP 401')`.
- 429 response rejects with `Error('Upstream HTTP 429')`.
- 500 response rejects with `Error('Upstream HTTP 500')`.
- Malformed JSON rejects with an error whose message starts with `JSON parse error:`.
- Request timeout rejects with `Error('Upstream timeout')`.

Tests must mock `https.get` so no real network calls are made.
