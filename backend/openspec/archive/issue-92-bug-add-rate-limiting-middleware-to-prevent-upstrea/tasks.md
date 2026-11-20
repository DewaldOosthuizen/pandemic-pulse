# Tasks: Issue #92

## Dependencies

- [ ] Run `npm install express-rate-limit@^7.5.0` and verify it appears under `dependencies` in `package.json`.

## Global Rate Limiter

- [ ] In `src/app/server.ts`, add `import rateLimit from 'express-rate-limit';` at the top of the file alongside the existing imports.
- [ ] Define a `globalLimiter` constant (30 req / IP / 60 s, `standardHeaders: true`, `legacyHeaders: false`) before or inside `initializeMiddleware()`.
- [ ] Call `this.app.use(globalLimiter)` in `initializeMiddleware()` immediately after the `express.urlencoded` registration and before the CORS block.
- [ ] Confirm the logger emits a message when the global limiter is registered (consistent with the existing middleware log pattern).

## Per-Route News Limiter

- [ ] In `src/app/routes/news/newsRoutes.ts`, add `import rateLimit from 'express-rate-limit';` at the top.
- [ ] Define a `newsSearchLimiter` constant (5 req / IP / 60 s, `standardHeaders: true`, `legacyHeaders: false`, `message` set to a JSON-compatible error string).
- [ ] Mount `newsSearchLimiter` as the first handler argument in `router.get('/search', newsSearchLimiter, async (req, res) => { ... })`.

## 429 / Retry-After Compliance

- [ ] Verify that when the global limiter fires, the response status is 429 and the `Retry-After` header is present (provided automatically by `standardHeaders: true`).
- [ ] Verify the same for the `newsSearchLimiter`.

## Tests

- [ ] Create `src/app/routes/news/newsRoutes.test.ts` (new file).
- [ ] In the test file, scaffold a minimal Express app that mounts `newsRoutes` with `newsSearchLimiter` configured to `max: 1` for test isolation.
- [ ] Write a test that sends 2 sequential GET requests to `/search` and asserts the second response has status 429.
- [ ] Assert the 429 response includes a `Retry-After` header.
- [ ] Ensure the test does not call the real NewsAPI (mock `getJson` or set `APPSETTING_NEWS_API_KEY` to a dummy value with `nock` or `jest.mock`).
- [ ] Run `npm test` and confirm all existing tests still pass alongside the new test.

## Documentation

- [ ] Add a `RATE_LIMITING` section to the project `README.md` (or equivalent docs) describing the global and per-route limits, the 429 behaviour, and how to tune limits via environment variables if that configurability is added.
