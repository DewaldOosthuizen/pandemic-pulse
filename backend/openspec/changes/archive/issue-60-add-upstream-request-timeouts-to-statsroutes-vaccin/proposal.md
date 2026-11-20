# Add Upstream Request Timeouts to statsRoutes, quoteRoutes, and activityGeneratorRoutes

## Overview

Node.js `https.request` has no built-in timeout. Without a `setTimeout` guard, a single
stalled upstream API will hold open a socket and an Express response object indefinitely.
Under concurrent load this causes file descriptor exhaustion, memory growth, and eventual
process death. `newsRoutes.ts` and `vaccineRoutes.ts` already apply the correct pattern
(a `responded` flag, `upstreamReq.setTimeout`, and a `upstreamReq.on('error')` handler
that distinguishes 504 from 502). The same pattern must be applied consistently to
`statsRoutes.ts`, `quoteRoutes.ts`, and `activityGeneratorRoutes.ts`. The README `.env`
table already documents `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` for newsRoutes but must
be updated to state it applies to all upstream routes.

---

## Issue 1 — statsRoutes: all four upstream handlers lack timeout guards

**File:** `src/app/routes/stats/statsRoutes.ts` (lines 34-57, 66-91, 101-122, 130-151)

**Problem:**
All four route handlers (`/all`, `/country`, `/historical`, `/continents`) call
`https.request(...).end()` inline without capturing the return value, so there is no
handle on which to call `setTimeout` or `destroy`. The `UPSTREAM_REQUEST_TIMEOUT_MS`
constant is not defined in this file. A slow disease.sh response will stall every
in-flight request.

**Fix (pattern shown for `/all`; identical structure for the other three handlers):**

Before (lines 34-57):
```typescript
router.get('/all', (req, res) => {
  https.request(`${basePath}/v3/covid-19/all?allowNull=false`,
    (r: http.IncomingMessage): void => {
      let data = '';
      r.on('data', (chunk: string): void => { data += chunk; });
      r.on('end', (): void => {
        try {
          const parsedData = JSON.parse(data);
          res.status(200)
            .send(ResourceHandler.returnSuccess('Successfully retrieved global stats', parsedData));
        } catch (error) {
          log.error(() => `Failed to parse response data: ${data}`);
          res.status(500)
            .send(ResourceHandler.returnError('Failed to parse global stats response', error));
        }
      });
      r.on('error', (err): void => {
        log.error(() => `Error in response: ${err.message}`);
        res.status(500)
          .send(ResourceHandler.returnError('Failed to retrieve global stats', err));
      });
    }).end();
});
```

After:
```typescript
const UPSTREAM_REQUEST_TIMEOUT_MS = Number(
  process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS || 30 * 1000
);

router.get('/all', (req, res) => {
  let responded = false;
  const upstreamReq = https.request(`${basePath}/v3/covid-19/all?allowNull=false`,
    (r: http.IncomingMessage): void => {
      let data = '';
      r.on('data', (chunk: string): void => { data += chunk; });
      r.on('end', (): void => {
        try {
          const parsedData = JSON.parse(data);
          if (!responded && !res.headersSent) {
            responded = true;
            res.status(200)
              .send(ResourceHandler.returnSuccess('Successfully retrieved global stats', parsedData));
          }
        } catch (error) {
          log.error(() => `Failed to parse response data: ${data}`);
          if (!responded && !res.headersSent) {
            responded = true;
            res.status(500)
              .send(ResourceHandler.returnError('Failed to parse global stats response', error));
          }
        }
      });
      r.on('error', (err): void => {
        log.error(() => `Error in response: ${err.message}`);
        if (!responded && !res.headersSent) {
          responded = true;
          res.status(500)
            .send(ResourceHandler.returnError('Failed to retrieve global stats', err));
        }
      });
    });

  upstreamReq.setTimeout(UPSTREAM_REQUEST_TIMEOUT_MS, () => {
    if (!responded && !res.headersSent) {
      responded = true;
      upstreamReq.destroy(new Error('Upstream request timeout'));
      res.status(504).send(ResourceHandler.returnError('Global stats request timed out', new Error('timeout')));
    } else {
      upstreamReq.destroy();
    }
  });

  upstreamReq.on('error', (err): void => {
    log.error('Upstream request failed:', err);
    const isTimeout = err instanceof Error && err.message.includes('timeout');
    const status = isTimeout ? 504 : 502;
    if (!responded && !res.headersSent) {
      responded = true;
      res.status(status).send(ResourceHandler.returnError('Failed to retrieve global stats', err));
    }
  });

  upstreamReq.end();
});
```

Apply the same transformation to `/country` (lines 66-91), `/historical` (lines 101-122),
and `/continents` (lines 130-151), adapting the error message strings accordingly.

---

## Issue 2 — quoteRoutes: `https.get` in `getAllInspirationalQuotes` has no timeout guard

**File:** `src/app/routes/quotes/quoteRoutes.ts` (lines 29-63)

**Problem:**
`getAllInspirationalQuotes` uses `https.get(...)` which internally calls `https.request`
and immediately invokes `.end()`, returning the request object only via `.on('error', ...)`
chaining. This means `setTimeout` cannot be called on the request. No timeout constant is
defined. A stalled quotable.io response hangs the Express response indefinitely; the
scheduler call at midnight also hangs silently with no observable error.

**Fix:**

Before (lines 29-63):
```typescript
function getAllInspirationalQuotes(res?: any) {
  https.get(`${basePath}/quotes`, (r: http.IncomingMessage) => {
    let data = '';
    r.on('data', (chunk: string) => { data += chunk; });
    r.on('end', () => {
      try {
        const response = JSON.parse(data);
        if (!response.results) { throw new Error('Unexpected response structure'); }
        quoteList = response.results.map((q: any) => ({
          text: q.content,
          author: q.author || 'Unknown',
        }));
        setQuote();
        if (res) { res.status(200).send(selectedQuote); }
      } catch (err) {
        log.error('Failed to parse response data', err);
        if (res) {
          res.status(500).send(ResourceHandler.returnError('Failed to parse result to JSON', err));
        }
      }
    });
  }).on('error', (err) => {
    log.error('Error during request', err);
    if (res) {
      res.status(500).send(ResourceHandler.returnError('Error occurred during request', err));
    }
  });
}
```

After:
```typescript
const UPSTREAM_REQUEST_TIMEOUT_MS = Number(
  process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS || 30 * 1000
);

function getAllInspirationalQuotes(res?: any) {
  let responded = false;
  const upstreamReq = https.request(`${basePath}/quotes`, (r: http.IncomingMessage) => {
    let data = '';
    r.on('data', (chunk: string) => { data += chunk; });
    r.on('end', () => {
      try {
        const response = JSON.parse(data);
        if (!response.results) { throw new Error('Unexpected response structure'); }
        quoteList = response.results.map((q: any) => ({
          text: q.content,
          author: q.author || 'Unknown',
        }));
        setQuote();
        if (res && !responded && !res.headersSent) {
          responded = true;
          res.status(200).send(selectedQuote);
        }
      } catch (err) {
        log.error('Failed to parse response data', err);
        if (res && !responded && !res.headersSent) {
          responded = true;
          res.status(500).send(ResourceHandler.returnError('Failed to parse result to JSON', err));
        }
      }
    });
    r.on('error', (err) => {
      log.error('Error during response stream', err);
      if (res && !responded && !res.headersSent) {
        responded = true;
        res.status(502).send(ResourceHandler.returnError('Error occurred during request', err));
      }
    });
  });

  upstreamReq.setTimeout(UPSTREAM_REQUEST_TIMEOUT_MS, () => {
    log.error('Quote upstream request timed out');
    upstreamReq.destroy(new Error('Upstream request timeout'));
    if (res && !responded && !res.headersSent) {
      responded = true;
      res.status(504).send(ResourceHandler.returnError('Quote request timed out', new Error('timeout')));
    }
  });

  upstreamReq.on('error', (err) => {
    log.error('Upstream request failed:', err);
    const isTimeout = err instanceof Error && err.message.includes('timeout');
    const status = isTimeout ? 504 : 502;
    if (res && !responded && !res.headersSent) {
      responded = true;
      res.status(status).send(ResourceHandler.returnError('Failed to retrieve quotes', err));
    }
  });

  upstreamReq.end();
}
```

Note: the `https.get` shorthand is replaced with `https.request` so that the request
object is captured before `.end()` is called, enabling `setTimeout` to be attached.

---

## Issue 3 — activityGeneratorRoutes: upstream call lacks timeout guard and `responded` flag

**File:** `src/app/routes/activityGenerator/activityGeneratorRoutes.ts` (lines 32-54)

**Problem:**
`https.request(options, ...)` is called and `.end()` is chained inline, discarding the
return value. No `responded` flag, no `setTimeout`, no `UPSTREAM_REQUEST_TIMEOUT_MS`
constant. A stalled boredapi.com call will hold the Express response indefinitely.

**Fix:**

Before (lines 32-54):
```typescript
  https.request(options,
    (r: http.IncomingMessage): void => {
      let data = '';
      r.on('data', (chunk: string): void => { data += chunk; });
      r.on('end', (): void => {
        try {
          const parsedData = JSON.parse(data);
          res.status(200)
            .send(ResourceHandler.returnSuccess('Successfully retrieved activity', parsedData));
        } catch (error) {
          log.warn(data);
          log.error('Failed to parse JSON response:', error);
          res.status(500)
            .send(ResourceHandler.returnError('Failed to parse JSON response', "Could not parse api response"));
        }
      });
      r.on('error', (err): void => {
        res.status(500)
          .send(ResourceHandler.returnError('Failed to generate activity', err));
      });
    }).end();
```

After:
```typescript
const UPSTREAM_REQUEST_TIMEOUT_MS = Number(
  process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS || 30 * 1000
);

// (inside router.get('/generate', ...))
  let responded = false;
  const upstreamReq = https.request(options,
    (r: http.IncomingMessage): void => {
      let data = '';
      r.on('data', (chunk: string): void => { data += chunk; });
      r.on('end', (): void => {
        try {
          const parsedData = JSON.parse(data);
          if (!responded && !res.headersSent) {
            responded = true;
            res.status(200)
              .send(ResourceHandler.returnSuccess('Successfully retrieved activity', parsedData));
          }
        } catch (error) {
          log.warn(data);
          log.error('Failed to parse JSON response:', error);
          if (!responded && !res.headersSent) {
            responded = true;
            res.status(500)
              .send(ResourceHandler.returnError('Failed to parse JSON response', 'Could not parse api response'));
          }
        }
      });
      r.on('error', (err): void => {
        if (!responded && !res.headersSent) {
          responded = true;
          res.status(500)
            .send(ResourceHandler.returnError('Failed to generate activity', err));
        }
      });
    });

  upstreamReq.setTimeout(UPSTREAM_REQUEST_TIMEOUT_MS, () => {
    if (!responded && !res.headersSent) {
      responded = true;
      upstreamReq.destroy(new Error('Upstream request timeout'));
      res.status(504).send(ResourceHandler.returnError('Activity request timed out', new Error('timeout')));
    } else {
      upstreamReq.destroy();
    }
  });

  upstreamReq.on('error', (err): void => {
    log.error('Upstream request failed:', err);
    const isTimeout = err instanceof Error && err.message.includes('timeout');
    const status = isTimeout ? 504 : 502;
    if (!responded && !res.headersSent) {
      responded = true;
      res.status(status).send(ResourceHandler.returnError('Failed to generate activity', err));
    }
  });

  upstreamReq.end();
```

---

## Issue 4 — README: `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` description is news-scoped

**File:** `README.md` (line 78)

**Problem:**
The current description reads `Upstream HTTP timeout in milliseconds` with no indication of
scope. After this change, the env var controls timeouts in five route files. The description
should make that clear so operators know a single env var gates all upstream timeout guards.

**Fix:**

Before (line 78):
```
| APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS | No       | 30000   | Upstream HTTP timeout in milliseconds |
```

After:
```
| APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS | No       | 30000   | Upstream HTTP request timeout (ms) — applies to all upstream routes: news, stats, vaccine, quotes, activity |
```

---

## Issue 5 — Existing test helpers in statsRoutes.test.ts do not support timeout simulation

**File:** `src/app/__tests__/statsRoutes.test.ts` (lines 13-37)

**Problem:**
`makeUpstreamMock` accepts only `dataChunks` and an optional `emitError`, with no
`timeoutImmediate` or `reqError` options. The `mockReq.setTimeout` stub does nothing
regardless of input. This means timeout and 502 paths in the refactored statsRoutes
cannot be exercised by the existing helper.

**Fix:**
Expand `makeUpstreamMock` to accept a `MockOpts` interface (matching the pattern in
`vaccineRoutes.test.ts` and `newsRoutes.test.ts`) and add timeout/502/504 test cases
for each of the four affected stat endpoints. The `quoteRoutes.test.ts` and
`activityGeneratorRoutes.test.ts` test files need the same expansion.
