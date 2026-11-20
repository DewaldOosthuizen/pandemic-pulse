# Tasks: Fix vaccineRoutes.ts — timeout, JSON.parse guard, double-response protection

## Source File Changes (src/app/routes/vaccine/vaccineRoutes.ts)

- [ ] Add `UPSTREAM_REQUEST_TIMEOUT_MS` constant at module scope, reading from
      `process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` with a 30 000 ms fallback
      (mirror of `newsRoutes.ts` lines 10–12)
- [ ] Capture the return value of `https.request(...)` into `const upstreamReq`
      instead of chaining `.end()` inline (currently line 27)
- [ ] Declare `let responded = false;` at the top of the `router.get('/vaccines', ...)`
      handler body
- [ ] Wrap the `JSON.parse(data)` call on line 21 in a try/catch block
- [ ] Guard the `res.status(200).send(...)` call in the `'end'` handler with
      `if (!responded && !res.headersSent)` and set `responded = true` before sending
- [ ] Add a catch block that logs the parse error via `log.error(...)` and sends a
      guarded `res.status(500)` response
- [ ] Guard the `res.status(500).send(...)` call in the response-stream `r.on('error')`
      handler with `if (!responded && !res.headersSent)` and set `responded = true`
- [ ] Add `upstreamReq.setTimeout(UPSTREAM_REQUEST_TIMEOUT_MS, callback)` after
      constructing `upstreamReq`
- [ ] Inside the timeout callback: guard with `!responded && !res.headersSent`, set
      `responded = true`, call `upstreamReq.destroy(new Error('Upstream request timeout'))`,
      and send `res.status(504)` via `ResourceHandler.returnError`; add an `else` branch
      that calls `upstreamReq.destroy()` without responding
- [ ] Add `upstreamReq.on('error', ...)` handler that detects timeout errors (message
      includes `'timeout'`) and sends 504, all other errors send 502, guarded by
      `!responded && !res.headersSent` and `responded = true`
- [ ] Move `upstreamReq.end()` to the bottom of the handler (after attaching all
      listeners)

## Test File Changes (src/app/__tests__/vaccineRoutes.test.ts)

- [ ] Add `destroy` stub to `mockReq` in `makeUpstreamMock`:
      `mockReq.destroy = jest.fn((err?) => { if (err) process.nextTick(() => mockReq.emit('error', err)); });`
- [ ] Add `setTimeout` stub to `mockReq` in `makeUpstreamMock`:
      `mockReq.setTimeout = jest.fn((ms, cb) => { if (opts.timeoutImmediate) process.nextTick(cb); });`
- [ ] Change `makeUpstreamMock` signature from `(dataChunks, emitError?)` to
      `(dataChunks, opts: { emitError?: Error; timeoutImmediate?: boolean; reqError?: Error } = {})`
- [ ] Update existing `'returns 500 when upstream stream emits an error'` test to use
      the new opts shape: `makeUpstreamMock([], { emitError: new Error('stream error') })`
- [ ] Remove (or replace) the `it.todo` at line 56 with a real test case
- [ ] Add test: `'returns 504 when upstream request stalls past timeout'` — pass
      `{ timeoutImmediate: true }`, assert `res.status === 504`
- [ ] Add test: `'returns 500 (not a crash) when upstream returns invalid JSON'` — pass
      malformed chunk (e.g. `'<html>not json</html>'`), assert `res.status === 500`
- [ ] Add test: `'returns 502 when upstream request emits a non-timeout error'` — pass
      `{ reqError: new Error('connection refused') }`, assert `res.status === 502`
- [ ] Verify no test produces a _"Cannot set headers after they are sent"_ console
      warning by asserting no duplicate `res.send` calls (or rely on supertest not
      throwing for non-duplicate scenarios)

## Verification

- [ ] Run `npx jest vaccineRoutes` — all tests pass, no `.todo` items remain
- [ ] Run `npx jest` — full suite still green, no regressions in `newsRoutes` or other
      route tests
- [ ] Confirm no _"Cannot set headers after they are sent to the client"_ warnings in
      test output
- [ ] Confirm TypeScript compiles cleanly: `npx tsc --noEmit`
