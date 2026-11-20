# Issue 63 — Add Integration Tests for Upstream API Failure, Timeout, and Malformed-JSON Scenarios

## Overview

The existing Jest suite under `src/app/__tests__/` is partially updated but still has meaningful
gaps in negative-path coverage. As it stands:

- `statsRoutes.test.ts` has no tests for non-array body payloads, nor for the `country`,
  `historical`, and `continents` 504 timeout path.
- `newsRoutes.test.ts` lacks a test asserting that a single response is emitted even when both
  the timeout callback and the request error handler fire in the same tick (the "double-send
  race" that the old `responded` flag guarded against).
- `quoteRoutes.test.ts` covers cold-cache fetch and network error, but is missing: a warm-cache
  hit (second request served from `quoteList` without calling `getJson` again), an upstream
  response that resolves but contains no `results` key (triggers the "Unexpected response
  structure" throw), and the nightly scheduler error-handling path.
- `activityGeneratorRoutes.test.ts` has a gap in the `participants` default-omitted path —
  the route calls `validateParticipants` with `undefined` which must return a default, not a
  ValidationError; that branch is untested.
- `jest.config.js` has a `coverageThreshold` of 70% for lines only. No branch or statement
  thresholds are set, so branches that are never executed are invisible to the gate.

The `httpClient.ts` unit tests (`__tests__/httpClient.test.ts`) already provide thorough coverage
of the HTTPS transport layer using the `makeHttpsMock` helper. Route tests should continue to mock
`../http/httpClient` at the module level (not `https` directly) to stay one abstraction level
higher and avoid duplicating that low-level mock setup.

## Issues

### Issue 1 — statsRoutes: missing 504 timeout coverage for /country, /historical, /continents

**File:** `src/app/__tests__/statsRoutes.test.ts` (lines 45–85)

The `GET /stats/all` describe block already tests the 504 path (line 38–42), but the identical
timeout branch in `/country`, `/historical`, and `/continents` has no corresponding test.
Each of those routes resolves the status from `err.message?.includes('timeout')` identically,
so one missed reject will silently pass.

Before (statsRoutes.test.ts, line 45–53 — country block has no 504 test):
```typescript
describe('GET /stats/country', () => {
  afterEach(() => jest.clearAllMocks());

  it('returns 502 on upstream error', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('upstream down'));
    const res = await request(app).get('/stats/country');
    expect(res.status).toBe(502);
  });
});
```

After (add the missing 504 case and a non-array body case):
```typescript
describe('GET /stats/country', () => {
  afterEach(() => jest.clearAllMocks());

  it('returns 502 on upstream error', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('upstream down'));
    const res = await request(app).get('/stats/country');
    expect(res.status).toBe(502);
  });

  it('returns 504 when upstream times out', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('Upstream timeout'));
    const res = await request(app).get('/stats/country');
    expect(res.status).toBe(504);
  });

  it('returns 200 even when upstream body is not an array (checkIfArray only logs)', async () => {
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: { message: 'not an array' } });
    const res = await request(app).get('/stats/country');
    // checkIfArray logs but does NOT throw — route still returns 200
    expect(res.status).toBe(200);
  });
});
```

The same 504 case and non-array-body case are needed for `/historical` and `/continents`.

### Issue 2 — newsRoutes: no test for the single-response-per-request guarantee

**File:** `src/app/__tests__/newsRoutes.test.ts` (lines 14–57)

The current newsRoutes.ts processes errors in a single catch block and has no `responded` flag.
However, a race is still possible if `getJson` rejects and Express has already started writing
headers from a prior middleware. The correct regression test is to assert that exactly one
response is sent per request under each failure mode. Without this, a future refactor
reintroducing async complexity (e.g. a retry wrapper) could re-introduce the double-send.

Before (no assertion on response count):
```typescript
it('returns 504 when upstream request timeout fires', async () => {
  mockGetJson.mockRejectedValueOnce(new Error('Upstream timeout'));
  const res = await request(app).get('/news/search');
  expect(res.status).toBe(504);
});
```

After (supertest naturally catches "Cannot set headers after they are sent" as an unhandled
rejection; add explicit spy to confirm res.send is called exactly once):
```typescript
it('sends exactly one response on timeout (no double-send)', async () => {
  mockGetJson.mockRejectedValueOnce(new Error('Upstream timeout'));
  const responses: number[] = [];
  // Intercept via a custom Express middleware to count responses
  const testApp = express();
  testApp.use((_req, res, next) => {
    const originalSend = res.send.bind(res);
    res.send = (...args: any[]) => { responses.push(res.statusCode); return originalSend(...args); };
    next();
  });
  testApp.use('/news', newsRouter);
  await request(testApp).get('/news/search');
  expect(responses).toHaveLength(1);
  expect(responses[0]).toBe(504);
});
```

### Issue 3 — quoteRoutes: missing warm-cache, unexpected-shape, and scheduler-error tests

**File:** `src/app/__tests__/quoteRoutes.test.ts` (lines 39–59)

Three branches in `quoteRoutes.ts` are untested:

a) Warm-cache hit: when `quoteList` is already populated, the route must NOT call `getJson`
   again — it should serve `selectedQuote` directly.

b) Unexpected response shape: when the upstream body resolves but has no `results` key,
   `fetchAndCacheQuotes` throws `Error('Unexpected response structure')` which the route
   handler catches and returns 502.

c) Scheduler error path (lines 59–65 in quoteRoutes.ts): the `scheduleJob` callback swallows
   errors with `log.error`. This is tested by calling the mock scheduler callback directly.

Before (no warm-cache or unexpected-shape tests):
```typescript
describe('GET /quotes/inspirational-quotes', () => {
  it('returns 200 with mocked upstream results', async () => { ... });
  it('returns 502 when upstream rejects ...', async () => { ... });
  it('returns 502 when upstream emits a network error', async () => { ... });
});
```

After (add three cases using `jest.isolateModules` pattern already present in the file):
```typescript
it('returns 200 from warm cache without re-fetching upstream', async () => {
  // First request populates cache
  const { app, request, getJsonMock } = makeTestContextWithMockRef({
    results: [{ content: 'Cached', author: 'X' }],
  });
  await request(app).get('/quotes/inspirational-quotes');
  // Second request must NOT call getJson again
  const res = await request(app).get('/quotes/inspirational-quotes');
  expect(res.status).toBe(200);
  expect(getJsonMock).toHaveBeenCalledTimes(1); // only the cold-cache fetch
});

it('returns 502 when upstream body lacks results key', async () => {
  const { app, request } = makeTestContext({ status: 'error' }); // no 'results'
  const res = await request(app).get('/quotes/inspirational-quotes');
  expect(res.status).toBe(502);
});

it('scheduler error handler swallows failure without crashing', async () => {
  // Capture the scheduleJob callback and invoke it with a getJson that rejects
  // Verify no unhandled rejection escapes
  ...
});
```

Note: `makeTestContext` must be refactored to return the `getJson` mock reference so the
warm-cache assertion can check `toHaveBeenCalledTimes`. This requires splitting `makeTestContext`
into a version that exposes the mock.

### Issue 4 — activityGeneratorRoutes: missing default-participants path

**File:** `src/app/__tests__/activityGeneratorRoutes.test.ts` (lines 14–54)

`validateParticipants(undefined)` is called when the `participants` query param is absent.
The current happy-path test at line 17 omits `participants` entirely and receives 200 — but
there is no explicit test asserting that omitting `participants` is *valid* (not a 400).
The distinction matters because if `validateParticipants` is changed to require the param,
the regression would be invisible without this test.

Before (happy-path test does not document the defaulting contract):
```typescript
it('returns 200 with valid upstream JSON mock', async () => {
  const payload = { activity: 'Go for a walk', type: 'relaxation', participants: 1 };
  mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
  const res = await request(app).get('/activity/generate'); // no participants param
  expect(res.status).toBe(200);
  expect(res.body.payload).toBeDefined();
});
```

After (split into two named tests to document the contract explicitly):
```typescript
it('returns 200 with explicit participants param', async () => {
  mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: { activity: 'Walk', participants: 1 } });
  const res = await request(app).get('/activity/generate?participants=1');
  expect(res.status).toBe(200);
});

it('returns 200 when participants param is omitted (uses default)', async () => {
  mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: { activity: 'Walk', participants: 1 } });
  const res = await request(app).get('/activity/generate');
  expect(res.status).toBe(200);
  // Confirm upstream was called with participants=1 (the validated default)
  expect(mockGetJson).toHaveBeenCalledWith(expect.stringContaining('participants=1'));
});
```

### Issue 5 — jest.config.js: coverage threshold covers lines only

**File:** `jest.config.js` (line 7)

The current gate (`lines: 70`) does not enforce branch or statement coverage. The most dangerous
gaps — unreachable error branches — are branch-coverage gaps, not line-coverage gaps.

Before:
```javascript
coverageThreshold: {
  global: { lines: 70 },
},
```

After:
```javascript
coverageThreshold: {
  global: { lines: 80, branches: 80, statements: 80 },
},
```

The 80% target aligns with the acceptance criteria in the issue. The existing tests, once
the new negative-path cases are added, are expected to satisfy this threshold. If they fall
short, individual per-file thresholds can be added as a follow-up.

### Issue 6 — newsRoutes.test.ts: JSON parse error maps to 502, not 500

**File:** `src/app/__tests__/newsRoutes.test.ts` (lines 37–42)

The existing test at line 37 has a misleading description ("returns 500 when upstream returns
invalid JSON") but the assertion correctly checks 502. The description must be corrected to
avoid confusion during future maintenance.

Before:
```typescript
it('returns 500 when upstream response body is invalid JSON', async () => {
  mockGetJson.mockRejectedValueOnce(new Error('JSON parse error: ...'));
  const res = await request(app).get('/news/search');
  // JSON parse error is not a timeout — maps to 502
  expect(res.status).toBe(502);
});
```

After:
```typescript
it('returns 502 when upstream response body is invalid JSON (JSON parse error is not a timeout)', async () => {
  mockGetJson.mockRejectedValueOnce(new Error('JSON parse error: ...'));
  const res = await request(app).get('/news/search');
  expect(res.status).toBe(502);
});
```
