# Tasks: Issue #103

## Core Fix

- [ ] In `src/app/http/httpClient.ts` `res.on('end')` handler, extract `statusCode` from `res.statusCode ?? 200` after parsing JSON.
- [ ] Reject with `new Error('Upstream HTTP ${statusCode}')` when `statusCode < 200 || statusCode >= 300`.
- [ ] Only call `resolve({ statusCode, body })` on the 2xx branch.

## Tests

- [ ] Create `src/app/http/httpClient.test.ts`.
- [ ] Mock `https.get` to return a fake response with configurable `statusCode` and body.
- [ ] Add test: 200 response resolves with correct `{ statusCode: 200, body }`.
- [ ] Add test: 401 response rejects with `Error('Upstream HTTP 401')`.
- [ ] Add test: 429 response rejects with `Error('Upstream HTTP 429')`.
- [ ] Add test: 500 response rejects with `Error('Upstream HTTP 500')`.
- [ ] Add test: malformed JSON rejects with error message starting with `JSON parse error:`.
- [ ] Add test: timeout rejects with `Error('Upstream timeout')`.

## Verification

- [ ] Run `npm test` — all pre-existing tests remain green.
- [ ] Confirm new `httpClient.test.ts` tests pass and cover all acceptance criteria in the issue.
- [ ] Confirm no route handler changes are required (error propagation flows naturally through `upstreamStatus()` in `src/app/utils/errorUtils.ts`).
