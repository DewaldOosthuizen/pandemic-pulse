# Fix: vaccineRoutes.ts missing request timeout, JSON.parse guard, and double-response protection

## Overview

`src/app/routes/vaccine/vaccineRoutes.ts` makes an outbound HTTPS request to
`disease.sh` with three defensive gaps that already have established solutions in
`newsRoutes.ts`:

1. No request timeout — a stalled upstream holds a Node.js socket and keeps the
   Express response open indefinitely.
2. No try/catch around `JSON.parse(data)` — malformed upstream JSON throws a
   synchronous `SyntaxError` inside the `'end'` event handler, propagating
   unhandled to the process instead of returning a tidy 500.
3. No `responded` guard flag — if the upstream stream emits both `'end'` and
   `'error'`, `res.send` is called twice, triggering the
   _"Cannot set headers after they are sent"_ warning.

The existing test file (`vaccineRoutes.test.ts`) already documents the JSON.parse
gap with an `it.todo` comment at line 56 and does not test timeout or
double-response scenarios because the infrastructure to do so is absent.

---

## Issues

### Issue 1 — No upstream request timeout

**File:** `src/app/routes/vaccine/vaccineRoutes.ts` (lines 12–27)

**Problem:** `https.request(...).end()` is called inline and the returned request
object is discarded. There is no `upstreamReq.setTimeout(...)` call, so a stalled
`disease.sh` endpoint holds a TCP socket and an Express response slot open forever.
Under moderate load on Azure this can exhaust the available connection pool.

**Fix:**

```ts
// Before (lines 12–27)
router.get('/vaccines', (req, res) => {
  https.request(`${basePath}/v3/covid-19/vaccine`,
    (r: http.IncomingMessage): void => {
      let data = '';
      r.on('data', (chunk: string): void => { data += chunk; });
      r.on('end', (): void => {
        res.status(200)
          .send(ResourceHandler.returnSuccess('Successfully retrieved vaccine data', JSON.parse(data)));
      });
      r.on('error', (err): void => {
        res.status(500)
          .send(ResourceHandler.returnError('Failed to retrieve vaccine data', err));
      });
    }).end();
});

// After
const UPSTREAM_REQUEST_TIMEOUT_MS = Number(
  process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS || 30 * 1000
);

router.get('/vaccines', (req, res) => {
  let responded = false;
  const upstreamReq = https.request(`${basePath}/v3/covid-19/vaccine`,
    (r: http.IncomingMessage): void => {
      // ... (see issues 2 & 3 below for inner handler)
    });

  upstreamReq.setTimeout(UPSTREAM_REQUEST_TIMEOUT_MS, () => {
    if (!responded && !res.headersSent) {
      responded = true;
      upstreamReq.destroy(new Error('Upstream request timeout'));
      res.status(504).send(ResourceHandler.returnError('Vaccine request timed out', new Error('timeout')));
    } else {
      upstreamReq.destroy();
    }
  });

  upstreamReq.on('error', (err): void => {
    log.error('Upstream request failed:', err);
    const isTimeout =
      err instanceof Error && typeof err.message === 'string' && err.message.includes('timeout');
    const status = isTimeout ? 504 : 502;
    if (!responded && !res.headersSent) {
      responded = true;
      res.status(status).send(ResourceHandler.returnError('Failed to retrieve vaccine data', err));
    }
  });

  upstreamReq.end();
});
```

---

### Issue 2 — No try/catch around JSON.parse

**File:** `src/app/routes/vaccine/vaccineRoutes.ts` (line 21)

**Problem:** `JSON.parse(data)` is called bare inside the `'end'` handler. If
`disease.sh` returns an HTML error page (e.g. a Cloudflare 503) the parse throws
a `SyntaxError` that propagates unhandled, either crashing the request cycle or
triggering Express's default error handler with a 500 that bypasses the `ResourceHandler`
envelope. The test file acknowledges this at line 56 with an `it.todo`.

**Fix:**

```ts
// Before (line 19–22)
r.on('end', (): void => {
  res.status(200)
    .send(ResourceHandler.returnSuccess('Successfully retrieved vaccine data', JSON.parse(data)));
});

// After
r.on('end', (): void => {
  try {
    const parsed = JSON.parse(data);
    if (!responded && !res.headersSent) {
      responded = true;
      res.status(200).send(ResourceHandler.returnSuccess('Successfully retrieved vaccine data', parsed));
    }
  } catch (error) {
    log.error('Failed to parse vaccine JSON:', error);
    if (!responded && !res.headersSent) {
      responded = true;
      res.status(500).send(ResourceHandler.returnError('Failed to parse vaccine response', error));
    }
  }
});
```

---

### Issue 3 — No double-response guard (responded flag)

**File:** `src/app/routes/vaccine/vaccineRoutes.ts` (lines 19–26)

**Problem:** Both the `r.on('end')` and `r.on('error')` handlers call `res.send`
unconditionally. If the Node HTTP client emits both events (e.g. the stream ends
then immediately errors due to a socket reset) `res.send` is called twice, producing
the _"Cannot set headers after they are sent to the client"_ warning and potentially
corrupting the response.

**Fix:**

Add a `let responded = false;` flag at the top of the route handler and guard every
`res.send` / `res.status` call with `if (!responded && !res.headersSent)`, setting
`responded = true` immediately before sending. This mirrors the pattern already used
in `newsRoutes.ts` lines 15, 43–44, 49–51, 56–58, 63–65, 72–78, 85–88.

---

### Issue 4 — Test coverage gaps in vaccineRoutes.test.ts

**File:** `src/app/__tests__/vaccineRoutes.test.ts`

**Problem:** The existing test suite covers only the happy path (200) and a response-
stream error (500). It does not test:
- Timeout path (504) — no `mockReq.setTimeout` stub exists.
- Invalid JSON path (500) — marked `it.todo` at line 56.
- Double-response / no duplicate-send scenario.

The `makeUpstreamMock` helper lacks `destroy` and `setTimeout` stubs on `mockReq`,
making it impossible to exercise the timeout branch without modifying the helper.

**Fix:**

Upgrade `makeUpstreamMock` to accept an options object (matching the pattern in
`newsRoutes.test.ts` lines 13–52) and add three new `it(...)` cases:

```ts
// mockReq needs destroy + setTimeout stubs
mockReq.destroy = jest.fn((err?: Error) => {
  if (err) { process.nextTick(() => mockReq.emit('error', err)); }
});
mockReq.setTimeout = jest.fn((ms: number, cb: () => void) => {
  if (opts.timeoutImmediate) { process.nextTick(cb); }
});

it('returns 504 when upstream request stalls past timeout', async () => { ... });
it('returns 500 when upstream returns invalid JSON', async () => { ... });
it('does not double-send when end and error both fire', async () => { ... });
```
