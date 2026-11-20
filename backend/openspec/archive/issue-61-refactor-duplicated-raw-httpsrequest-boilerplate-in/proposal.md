# Refactor Duplicated Raw https.request Boilerplate into a Shared HTTP Client Utility

## Overview

Five route files independently re-implement the same `https.request` pattern: manual
chunk accumulation into `data`, `JSON.parse` in the `end` handler, inline error
callbacks, and inconsistently applied timeout logic. This copy-paste infrastructure
violates DRY and means any correctness fix (such as timeout coverage) must be applied
in N places and is routinely missed. Centralising all outbound JSON HTTP calls into a
single typed helper eliminates the duplication, enforces uniform timeout and error
semantics, and gives a single place to layer future cross-cutting concerns (retry,
circuit-breaking, response size limits, structured logging).

---

## Issue 1 — Repeated chunk-accumulation and JSON.parse boilerplate

**Files:**
- `src/app/routes/stats/statsRoutes.ts` (lines 35-57, 68-90, 102-121, 131-151)
- `src/app/routes/vaccine/vaccineRoutes.ts` (lines 17-44)
- `src/app/routes/news/newsRoutes.ts` (lines 39-74)
- `src/app/routes/quotes/quoteRoutes.ts` (lines 30-62)
- `src/app/routes/activityGenerator/activityGeneratorRoutes.ts` (lines 32-54)

**Problem:**
Every handler contains the same three-part pattern. There are at least 9 copies across
the codebase. Any bug in this pattern (e.g. missing `req.on('error')`) must be
manually fixed everywhere.

```typescript
// BEFORE — repeated verbatim in every route handler
https.request(url, (r: http.IncomingMessage): void => {
  let data = '';
  r.on('data', (chunk: string): void => {
    data += chunk;
  });
  r.on('end', (): void => {
    try {
      const parsedData = JSON.parse(data);
      res.status(200).send(ResourceHandler.returnSuccess('...', parsedData));
    } catch (error) {
      log.error(() => `Failed to parse response data: ${data}`);
      res.status(500).send(ResourceHandler.returnError('...', error));
    }
  });
  r.on('error', (err): void => {
    res.status(500).send(ResourceHandler.returnError('...', err));
  });
}).end();
```

**Fix:**
Create `src/app/http/httpClient.ts` with a single typed `getJson<T>` helper that owns
the accumulation, parse, timeout, and error logic once.

```typescript
// AFTER — src/app/http/httpClient.ts (new file)
import https from 'https';

export interface HttpResponse<T> {
  statusCode: number;
  body: T;
}

export function getJson<T>(url: string, timeoutMs = 30_000): Promise<HttpResponse<T>> {
  return new Promise((resolve, reject) => {
    const req = https.get(url, (res) => {
      let raw = '';
      res.on('data', (chunk: string) => (raw += chunk));
      res.on('end', () => {
        try {
          resolve({ statusCode: res.statusCode ?? 200, body: JSON.parse(raw) as T });
        } catch (e) {
          reject(new Error(`JSON parse error: ${e}`));
        }
      });
      res.on('error', reject);
    });
    req.setTimeout(timeoutMs, () => req.destroy(new Error('Upstream timeout')));
    req.on('error', reject);
  });
}
```

Route handler after refactor:

```typescript
// AFTER — statsRoutes.ts /all handler
router.get('/all', async (req, res) => {
  try {
    const { body } = await getJson(`${basePath}/v3/covid-19/all?allowNull=false`);
    res.status(200).send(ResourceHandler.returnSuccess('Successfully retrieved global stats', body));
  } catch (err: any) {
    log.error(() => `Failed to retrieve global stats: ${err}`);
    const status = err.message?.includes('timeout') ? 504 : 502;
    res.status(status).send(ResourceHandler.returnError('Failed to retrieve global stats', err));
  }
});
```

---

## Issue 2 — Inconsistent timeout coverage

**Files:**
- `src/app/routes/stats/statsRoutes.ts` — no timeout on any of the four handlers
- `src/app/routes/activityGenerator/activityGeneratorRoutes.ts` (line 32-54) — no timeout
- `src/app/routes/quotes/quoteRoutes.ts` (line 30-62) — no timeout

**Problem:**
`vaccineRoutes.ts` and `newsRoutes.ts` have timeout logic; the other three files have
none. A slow upstream call in statsRoutes can hold an Express worker indefinitely.

**Fix:**
`getJson` applies `req.setTimeout(timeoutMs, ...)` uniformly for every call. The
default `timeoutMs` is read from `process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS`
(honouring the existing env-var convention) or falls back to 30 000 ms.

```typescript
// AFTER — timeout resolved at module initialisation, consistent across all callers
const DEFAULT_TIMEOUT_MS = Number(
  process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS || 30_000
);

export function getJson<T>(url: string, timeoutMs = DEFAULT_TIMEOUT_MS): ...
```

---

## Issue 3 — Inconsistent HTTP status codes on errors (500 vs 502/504)

**Files:**
- `src/app/routes/stats/statsRoutes.ts` (lines 48, 54, 81, 87, 113, 118, 143, 148) — all use 500
- `src/app/routes/activityGenerator/activityGeneratorRoutes.ts` (lines 46, 51) — uses 500
- `src/app/routes/quotes/quoteRoutes.ts` (lines 52, 59) — uses 500

**Problem:**
`vaccineRoutes.ts` and `newsRoutes.ts` correctly distinguish 504 (timeout) from 502
(upstream connection failure). The other three return a generic 500 in all error
cases, which makes downstream callers and monitoring unable to distinguish a timeout
from an application bug.

**Fix:**
With `getJson` throwing `Error('Upstream timeout')` on timeout, every handler uses the
same two-line status discrimination:

```typescript
// AFTER — uniform in every route handler
const status = err.message?.includes('timeout') ? 504 : 502;
res.status(status).send(ResourceHandler.returnError('...', err));
```

---

## Issue 4 — newsRoutes and activityGeneratorRoutes pass raw options objects

**Files:**
- `src/app/routes/news/newsRoutes.ts` (lines 27-35)
- `src/app/routes/activityGenerator/activityGeneratorRoutes.ts` (lines 25-30)

**Problem:**
These two files construct an `https.RequestOptions` object (hostname + path) because
the API key must not be logged. The `getJson` helper will accept a full URL string,
so the options object can be replaced by URL construction, keeping the secret-safe
logging pattern intact.

**Fix:**

```typescript
// AFTER — newsRoutes.ts: construct URL explicitly; log only the safe URL
const safeUrl = `https://${basePath}/v2/everything${queryString}`;
log.info(() => `URL for news search: ${safeUrl}`);
const requestUrl = `${safeUrl}&apiKey=${process.env.APPSETTING_NEWS_API_KEY}`;
const { body } = await getJson(requestUrl);
```

```typescript
// AFTER — activityGeneratorRoutes.ts: fold options into a URL string
const url = `https://${basePath}/api/activity?participants=${participants}${typeParam}`;
const { body } = await getJson(encodeURI(url));
```

---

## Issue 5 — quoteRoutes uses a non-async callback-based function

**File:** `src/app/routes/quotes/quoteRoutes.ts` (lines 29-62)

**Problem:**
`getAllInspirationalQuotes` is a plain function that accepts an optional Express `res`
object as a side-channel to respond to the caller. This makes the function hard to
test and couples it to Express internals.

**Fix:**
Convert `getAllInspirationalQuotes` to an `async` function returning a Promise. The
route handler and the scheduler both `await` it. The `res` parameter is removed.

```typescript
// BEFORE
function getAllInspirationalQuotes(res?: any) {
  https.get(`${basePath}/quotes`, (r) => { ... });
}

// AFTER
async function fetchAndCacheQuotes(): Promise<void> {
  const { body } = await getJson<{ results: Array<{ content: string; author: string }> }>(
    `${basePath}/quotes`
  );
  if (!body.results) throw new Error('Unexpected response structure');
  quoteList = body.results.map((q) => ({ text: q.content, author: q.author || 'Unknown' }));
  setQuote();
}

router.get('/inspirational-quotes', async (req, res) => {
  try {
    if (!quoteList.length || !selectedQuote) await fetchAndCacheQuotes();
    res.status(200).send(selectedQuote);
  } catch (err: any) {
    res.status(502).send(ResourceHandler.returnError('Failed to retrieve quote', err));
  }
});
```
