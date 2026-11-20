# Tasks: Fix APPSETTING_NEWS_API_KEY Leaked in Plain-Text Logs

## Security Fix — Route Handler

- [ ] In `src/app/routes/news/newsRoutes.ts` line 16, remove the `apiKey`
      parameter from the initial `url` assignment so the variable starts as
      `/v2/everything` with no query string at all.
- [ ] Rename the variable to `safeUrl` to make its intent explicit.
- [ ] Update the `checkKeywords`, `checkLanguage`, and `checkPage` helper calls
      (lines 17–19) to pass `safeUrl` instead of `url`.
- [ ] Ensure the helpers produce a well-formed query string when `safeUrl` has
      no pre-existing query parameters — either prefix the first parameter with
      `?` instead of `&`, or restructure the initial value to include `?` so
      helpers always append `&`.
- [ ] After the helper calls, introduce a new `requestUrl` variable that is
      `safeUrl + '&apiKey=' + process.env.APPSETTING_NEWS_API_KEY`.
- [ ] Update `options.path` (line 23) to reference `encodeURI(requestUrl)` so
      the actual HTTPS request still carries the key.
- [ ] Update the `log.info` call (line 31) to reference `safeUrl` instead of
      `url` / `requestUrl` so the log line contains no key.
- [ ] Verify no other `log.*` call anywhere in the file references the full
      `requestUrl` or `apiKey`.

## Test Coverage

- [ ] Install Jest (or Vitest) and the relevant TypeScript preset as dev
      dependencies (e.g. `jest`, `ts-jest`, `@types/jest`) since no test
      framework is currently configured in `package.json`.
- [ ] Add a `jest.config.ts` (or `vitest.config.ts`) at the project root
      configured to pick up `**/*.test.ts` files under `src/`.
- [ ] Update the `"test"` script in `package.json` to run the test suite
      instead of the current `echo "Error: no test specified"` placeholder.
- [ ] Create `src/app/routes/news/newsRoutes.test.ts`.
- [ ] In the test file, set `process.env.APPSETTING_NEWS_API_KEY` to a known
      sentinel value before each test and restore / delete it after.
- [ ] Write a test: spy on `log.info`; invoke the `/search` route handler with
      a mock `https.request`; assert that no captured log message contains the
      sentinel key value.
- [ ] Write a test: capture the `path` argument passed to `https.request`;
      assert it includes `apiKey=<sentinel>` so the upstream call is verified
      to still carry the key.
- [ ] Confirm all tests pass with `npm test` before marking this changeset
      complete.

## Operational / Post-Deploy

- [ ] Rotate the `APPSETTING_NEWS_API_KEY` value in the NewsAPI dashboard
      immediately after the fixed version is deployed to production.
- [ ] Update the Azure App Service application setting with the new key value.
- [ ] Review and purge any retained log exports or log-stream recordings that
      may contain the old key value.
- [ ] Confirm with the team that no other service or CI secret stores the old
      key value (GitHub Actions secrets, local `.env` files, etc.).

## Documentation

- [ ] Add a comment above the `safeUrl` / `requestUrl` block explaining why the
      URL is split in two — future readers must understand the security intent
      and not "simplify" it back to a single variable.
