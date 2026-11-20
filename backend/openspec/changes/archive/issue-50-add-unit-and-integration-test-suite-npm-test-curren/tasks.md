# Tasks: Add Unit and Integration Test Suite

## Dependencies

- [ ] Install jest, ts-jest, @types/jest, supertest, @types/supertest as devDependencies
      (`npm install --save-dev jest ts-jest @types/jest supertest @types/supertest`)

## Configuration

- [ ] Create `jest.config.js` at project root with `preset: 'ts-jest'`,
      `testEnvironment: 'node'`, roots pointing to `src/`, and `coverageThreshold`
      set to `{ global: { lines: 70 } }`
- [ ] Update `package.json` `scripts.test` from the echo placeholder to `jest --coverage`
      (file: `package.json`, line 6)
- [ ] Add `scripts.test:watch` as `jest --watch` to `package.json` for local development

## CI Workflow

- [ ] Uncomment (re-enable) the `- run: npm test` step in
      `.github/workflows/node.js.yml` (line 27)
- [ ] Verify the workflow YAML is valid after the change

## Test Directory

- [ ] Create `src/app/__tests__/` directory

## Unit Tests — ResourceHandler

- [ ] Create `src/app/__tests__/resourceResponseHandler.test.ts`
- [ ] Test `ResourceHandler.returnSuccess`: assert `status === 200`, `message` is
      the passed string, and `payload` equals the passed JSON object
- [ ] Test `ResourceHandler.returnError`: assert `status === 500`, `message` is
      the passed string, and no `payload` key is present

## Integration Tests — Stats Routes

- [ ] Create `src/app/__tests__/statsRoutes.test.ts` with a local Express app
      mounting the stats router at `/stats`
- [ ] Test `GET /stats/health` returns 200 and `{ status: 'up' }` in `payload`
- [ ] Test `GET /stats/all` returns 500 when the upstream `https.request` response
      stream emits an error event (mock `https.request`)
- [ ] Test `GET /stats/all` returns 500 when upstream response body is invalid JSON
      (mock `https.request` to deliver malformed data)
- [ ] Test `GET /stats/country` returns 500 on upstream error (mock `https.request`)
- [ ] Test `GET /stats/historical` returns 500 on upstream error (mock `https.request`)
- [ ] Test `GET /stats/continents` returns 500 on upstream error (mock `https.request`)

## Integration Tests — News Routes

- [ ] Create `src/app/__tests__/newsRoutes.test.ts` with a local Express app
      mounting the news router at `/news`
- [ ] Test `GET /news/search` returns 200 when upstream mock returns
      `{ articles: [...] }`
- [ ] Test `GET /news/search` returns 504 when the upstream request timeout fires
      (set `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS=1` and delay mock response)
- [ ] Test `GET /news/search` returns 502 when upstream request emits a non-timeout
      error
- [ ] Test `GET /news/search` returns 500 when upstream response body is invalid JSON
- [ ] Test `GET /news/search` returns 500 when upstream returns a response without
      `articles` (e.g. `{ status: 'error' }`)

## Integration Tests — Vaccine Routes

- [ ] Create `src/app/__tests__/vaccineRoutes.test.ts` with a local Express app
      mounting the vaccine router at `/vaccine`
- [ ] Test `GET /vaccine/vaccines` returns 200 with valid upstream JSON mock
- [ ] Test `GET /vaccine/vaccines` upstream error returns 500 (mock `https.request`
      response stream error event)
- [ ] Test `GET /vaccine/vaccines` invalid JSON from upstream — document current
      crash behaviour as a known bug; assert 500 once the try/catch fix is applied
      (file: `src/app/routes/vaccine/vaccineRoutes.ts`, line 20)

## Integration Tests — Activity Generator Routes

- [ ] Create `src/app/__tests__/activityGeneratorRoutes.test.ts` with a local
      Express app mounting the activity router at `/activity`
- [ ] Test `GET /activity/generate` returns 200 with valid upstream JSON mock
- [ ] Test `GET /activity/generate` returns 500 when upstream response is invalid JSON
- [ ] Test `GET /activity/generate` returns 500 on upstream stream error

## Integration Tests — Quote Routes

- [ ] Create `src/app/__tests__/quoteRoutes.test.ts`
- [ ] Stub `node-schedule`'s `scheduleJob` to a no-op so the scheduler does not
      start during tests (use `jest.mock('node-schedule')`)
- [ ] Test `GET /quotes/inspirational-quotes` returns 200 with mocked upstream
      `{ results: [{ content: '...', author: '...' }] }`
- [ ] Test `GET /quotes/inspirational-quotes` returns 500 when upstream response
      is invalid JSON
- [ ] Test `GET /quotes/inspirational-quotes` returns 500 when upstream emits an
      error event

## Coverage Gate

- [ ] Run `npm test` locally and confirm exit code 0
- [ ] Confirm Jest coverage report shows ≥ 70 % line coverage for `src/`
      (excluding `src/app/app.ts` and `src/app/server.ts`)
- [ ] Push to a PR branch and confirm GitHub Actions CI passes on the `npm test`
      step with green status
