# Add Unit and Integration Test Suite

## Overview

The project has zero automated test coverage. `package.json` defines
`"test": "echo \"Error: no test specified\" && exit 1"`, so every `npm test`
invocation exits non-zero. The GitHub Actions workflow
(`.github/workflows/node.js.yml`) currently comments out the `npm test` step
to avoid the permanent failure, meaning CI provides no regression protection.
With five route modules, a shared `ResourceHandler`, and upstream HTTP proxying
with timeout guards, there are numerous error paths that have never been
exercised. This changeset introduces Jest + ts-jest, a `supertest`-based
integration harness, and a minimum test corpus that brings line coverage to
≥ 70 % across `src/`.

---

## Issues

### Issue 1 — `package.json` test script always exits 1

**File:** `package.json` (line 6)

**Problem:** The test script is a placeholder that always fails. Any developer
or CI step that runs `npm test` is guaranteed to see a non-zero exit code.

**Fix:**
```json
// Before
"test": "echo \"Error: no test specified\" && exit 1"

// After
"test": "jest --coverage",
"test:watch": "jest --watch"
```

New devDependencies to add:
```json
"jest": "^29.0.0",
"ts-jest": "^29.0.0",
"@types/jest": "^29.0.0",
"supertest": "^6.3.0",
"@types/supertest": "^2.0.16"
```

---

### Issue 2 — No Jest configuration file

**File:** `jest.config.js` (does not exist)

**Problem:** Without a Jest config, `ts-jest` cannot transpile TypeScript test
files and Jest does not know where to look for tests.

**Fix:** Create `jest.config.js` at project root:
```js
// After (new file)
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  collectCoverageFrom: ['src/**/*.ts', '!src/app/app.ts', '!src/app/server.ts'],
  coverageThreshold: {
    global: { lines: 70 },
  },
};
```

---

### Issue 3 — CI workflow comments out `npm test`

**File:** `.github/workflows/node.js.yml` (line 27)

**Problem:** The test step is commented out (`# - run: npm test`), so the
CI pipeline never validates code correctness. After tests are added, the step
must be re-enabled.

**Fix:**
```yaml
# Before
#  - run: npm ci
    - run: npm install
    - run: npm run build --if-present
# - run: npm test

# After
#  - run: npm ci
    - run: npm install
    - run: npm run build --if-present
    - run: npm test
```

---

### Issue 4 — `ResourceHandler` has no unit tests

**File:** `src/app/resource-response-handling/resourceResponseHandler.ts`

**Problem:** `returnSuccess` and `returnError` construct the response envelope
that every route sends to clients. Their shape is never verified. Note also that
line 7 contains a typo: `process.env.DUBUG` should be `process.env.DEBUG` —
the debug branch is dead code in every environment.

**Fix:** Create
`src/app/__tests__/resourceResponseHandler.test.ts`:
```ts
// After (new file)
import { ResourceHandler } from '../resource-response-handling/resourceResponseHandler';

describe('ResourceHandler', () => {
  describe('returnSuccess', () => {
    it('returns status 200 with message and payload', () => {
      const payload = JSON.parse('{"key":"value"}');
      const result = ResourceHandler.returnSuccess('ok', payload);
      expect(result.status).toBe(200);
      expect(result.message).toBe('ok');
      expect(result.payload).toEqual({ key: 'value' });
    });
  });

  describe('returnError', () => {
    it('returns status 500 with message and no payload', () => {
      const result = ResourceHandler.returnError('fail', new Error('boom'));
      expect(result.status).toBe(500);
      expect(result.message).toBe('fail');
      expect((result as any).payload).toBeUndefined();
    });
  });
});
```

---

### Issue 5 — `GET /stats/health` has no test

**File:** `src/app/routes/stats/statsRoutes.ts` (line 23)

**Problem:** The health-check endpoint is the simplest route to verify and the
most critical for production liveness probes, yet it is untested.

**Fix:** Create `src/app/__tests__/statsRoutes.test.ts` with at minimum:
```ts
// After (new file — excerpt)
import request from 'supertest';
import express from 'express';
import statsRouter from '../routes/stats/statsRoutes';

const app = express();
app.use('/stats', statsRouter);

describe('GET /stats/health', () => {
  it('returns 200 with status up', async () => {
    const res = await request(app).get('/stats/health');
    expect(res.status).toBe(200);
    expect(res.body.payload).toEqual({ status: 'up' });
  });
});
```

---

### Issue 6 — `GET /stats/all` upstream error path untested

**File:** `src/app/routes/stats/statsRoutes.ts` (lines 34–57)

**Problem:** The `https.request` call streams data from disease.sh. The error
handler on the response stream (`r.on('error', ...)`) sends a 500 but has never
been exercised. An upstream failure in production would silently return an
unexpected response if the guard misfired.

**Fix:** Add a test in `statsRoutes.test.ts` that mocks Node's `https` module
and triggers the `error` event:
```ts
// After (excerpt)
import * as https from 'https';
import { EventEmitter } from 'events';

describe('GET /stats/all', () => {
  it('returns 500 when upstream emits an error', async () => {
    const mockReq = new EventEmitter() as any;
    mockReq.end = jest.fn();
    const mockRes = new EventEmitter() as any;
    jest.spyOn(https, 'request').mockImplementationOnce((_url, cb) => {
      process.nextTick(() => (cb as Function)(mockRes));
      process.nextTick(() => mockRes.emit('error', new Error('upstream down')));
      return mockReq;
    });

    const res = await request(app).get('/stats/all');
    expect(res.status).toBe(500);
  });
});
```

---

### Issue 7 — `GET /news/search` timeout path untested

**File:** `src/app/routes/news/newsRoutes.ts` (lines 71–79)

**Problem:** The timeout guard added to `newsRoutes.ts` sends a 504 and
destroys the upstream request. This branch is entirely untested. A regression
here would cause the server to hang on slow upstream responses.

**Fix:** Create `src/app/__tests__/newsRoutes.test.ts`:
```ts
// After (new file — excerpt)
describe('GET /news/search — timeout', () => {
  it('returns 504 when upstream times out', async () => {
    // Mock https.request to invoke the setTimeout callback immediately
    // by calling upstreamReq.emit('timeout') after a tick.
    // Verify res.status === 504 and body.message contains 'Failed to retrieve news'.
  });
});

describe('GET /news/search — success', () => {
  it('returns 200 when upstream returns articles', async () => {
    // Mock https.request to emit 'data' then 'end' with a valid articles payload.
    // Verify res.status === 200 and res.body.payload.articles is defined.
  });
});
```

---

### Issue 8 — `GET /vaccine/vaccines` JSON.parse failure is unguarded

**File:** `src/app/routes/vaccine/vaccineRoutes.ts` (lines 19–22)

**Problem:** The `r.on('end')` handler calls `JSON.parse(data)` directly without
a try/catch. If the upstream returns malformed JSON (e.g. an HTML error page),
the handler throws synchronously inside the `http.IncomingMessage` event
callback, crashing the Node process with an unhandled exception rather than
returning a 500 to the client.

**Fix:** The test must document the current broken behaviour and act as a
regression guard once the bug is fixed (tracked separately). Create
`src/app/__tests__/vaccineRoutes.test.ts`:
```ts
// After (new file — excerpt)
describe('GET /vaccine/vaccines — parse failure', () => {
  it('returns 500 (not a crash) when upstream returns invalid JSON', async () => {
    // Mock https.request to deliver '<html>error</html>' as data.
    // After the fix is applied, expect res.status === 500.
    // Until fixed, this test documents the known crash behaviour.
  });
});
```

---

### Issue 9 — Test directory structure missing

**File:** `src/app/__tests__/` (does not exist)

**Problem:** There is no `__tests__` directory. Jest's default `testMatch`
pattern looks for files in `__tests__` directories or files named `*.test.ts`.
The directory must be created alongside the test files.

**Fix:** Create `src/app/__tests__/` and place all test files inside it,
mirroring the source structure:
```
src/app/__tests__/
  resourceResponseHandler.test.ts
  statsRoutes.test.ts
  newsRoutes.test.ts
  vaccineRoutes.test.ts
  quoteRoutes.test.ts        (optional — scheduler complicates setup)
  activityGeneratorRoutes.test.ts
```
