# Tasks: Issue 63 — Integration Tests for Upstream Failure, Timeout, and Malformed-JSON

## statsRoutes — Extend Negative-Path Coverage

- [ ] Add `returns 504 when upstream times out` to `describe('GET /stats/country')` block
      (file: `src/app/__tests__/statsRoutes.test.ts`, after line 52)
- [ ] Add `returns 200 even when upstream body is not an array (checkIfArray only logs)` to
      `describe('GET /stats/country')` block — asserts 200 status because `checkIfArray` logs
      but does NOT throw (file: `src/app/__tests__/statsRoutes.test.ts`)
- [ ] Add `returns 504 when upstream times out` to `describe('GET /stats/historical')` block
      (file: `src/app/__tests__/statsRoutes.test.ts`, after line 62)
- [ ] Add `returns 200 even when upstream body is not an array` to
      `describe('GET /stats/historical')` block (file: `src/app/__tests__/statsRoutes.test.ts`)
- [ ] Add `returns 504 when upstream times out` to `describe('GET /stats/continents')` block
      (file: `src/app/__tests__/statsRoutes.test.ts`, after line 84)
- [ ] Add `returns 200 even when upstream body is not an array` to
      `describe('GET /stats/continents')` block (file: `src/app/__tests__/statsRoutes.test.ts`)

## newsRoutes — Single-Response Guarantee and Description Fix

- [ ] Fix misleading test description on the JSON parse error test from
      `returns 500 when upstream response body is invalid JSON` to
      `returns 502 when upstream response body is invalid JSON (JSON parse error is not a timeout)`
      (file: `src/app/__tests__/newsRoutes.test.ts`, line 37)
- [ ] Add `sends exactly one response on timeout (no double-send)` test that intercepts
      `res.send` via a wrapping middleware, fires a timeout rejection, and asserts
      `responses` array has length 1 and value 504
      (file: `src/app/__tests__/newsRoutes.test.ts`)
- [ ] Add `sends exactly one response on network error (no double-send)` variant of the
      above for the 502 path (file: `src/app/__tests__/newsRoutes.test.ts`)

## quoteRoutes — Warm-Cache, Unexpected Shape, and Scheduler Error

- [ ] Refactor `makeTestContext` to return the `getJson` mock reference so tests can assert
      call counts — rename internal variant to `makeTestContextWithMockRef`
      (file: `src/app/__tests__/quoteRoutes.test.ts`, lines 4–37)
- [ ] Add `returns 200 from warm cache without re-fetching upstream` — makes two sequential
      requests; asserts `getJson` was called exactly once (cold-cache fetch only)
      (file: `src/app/__tests__/quoteRoutes.test.ts`)
- [ ] Add `returns 502 when upstream body lacks results key` — resolves `getJson` with a body
      of `{ status: 'error' }` (no `results`); asserts 502
      (file: `src/app/__tests__/quoteRoutes.test.ts`)
- [ ] Add `scheduler callback swallows error without unhandled rejection` — captures the
      `scheduleJob` callback via mock, invokes it with a `getJson` rejection, and asserts
      no unhandled rejection escapes (use `process.on('unhandledRejection', ...)` probe)
      (file: `src/app/__tests__/quoteRoutes.test.ts`)

## activityGeneratorRoutes — Default-Participants Contract

- [ ] Split the existing `returns 200 with valid upstream JSON mock` test into two named tests:
      `returns 200 with explicit participants param` and
      `returns 200 when participants param is omitted (uses default)`
      (file: `src/app/__tests__/activityGeneratorRoutes.test.ts`, lines 17–23)
- [ ] In the `omitted participants` variant add assertion:
      `expect(mockGetJson).toHaveBeenCalledWith(expect.stringContaining('participants=1'))`
      to confirm the default value is forwarded to the upstream URL
      (file: `src/app/__tests__/activityGeneratorRoutes.test.ts`)

## Coverage Gate — Raise Threshold in jest.config.js

- [ ] Update `jest.config.js` `coverageThreshold.global` to include `branches: 80` and
      `statements: 80` in addition to the existing `lines: 70` (raise lines to 80 as well)
      (file: `jest.config.js`, line 7)
- [ ] Run `npx jest --coverage` locally and confirm all thresholds pass before merging

## Verification

- [ ] Run full test suite: `npx jest --coverage` — zero failures, all thresholds satisfied
- [ ] Confirm no test makes a real network call (all `getJson` calls are mocked via
      `jest.mock('../http/httpClient')` or `jest.isolateModules` pattern)
- [ ] Confirm CI pipeline passes with the new threshold values
