# Tasks: Fix `process.env.DUBUG` Typo in ResourceHandler

## Source Fixes

- [ ] In `src/app/resource-response-handling/resourceResponseHandler.ts` line 7,
      replace `process.env.DUBUG` with `process.env.APPSETTING_DEBUG` in
      the `returnError` method.
- [ ] In `src/app/resource-response-handling/resourceResponseHandler.ts` line 16,
      replace `process.env.DUBUG` with `process.env.APPSETTING_DEBUG` in
      the `returnSuccess` method.
- [ ] In `src/app/resource-response-handling/resourceResponseHandler.ts` line 17,
      replace `log.error(...)` with `log.info(...)` inside the debug branch of
      `returnSuccess` so successful responses are never emitted at ERROR level.
- [ ] Trim the trailing whitespace in the else-branch string literal on line 10
      (`"Following error occurred during request  "` -> `"Following error occurred during request"`).
- [ ] Trim the extra space in the else-branch string literal on line 19
      (`"Request response : ${apiMessage}"` -> `"Request response: ${apiMessage}"`).

## Environment Validation

- [ ] In `src/app/app.ts` lines 7–11, uncomment the `cleanEnv` block.
- [ ] Add `APPSETTING_DEBUG: str({ default: 'false' })` to the `cleanEnv` schema.
- [ ] Ensure `bool` or `str` is the appropriate envalid validator for
      `APPSETTING_DEBUG` and import it from `envalid` if not already imported.
- [ ] Verify that all other variables already listed in the commented-out block
      (`APPSETTING_NEWS_API_KEY`, `port`/`APPSETTING_PORT`,
      `APPSETTING_ENABLE_CORS`) have matching entries in the `.env` file and
      use `default` values where the variable is optional, to avoid breaking
      local development environments that lack a full `.env`.

## Tests

- [ ] Create a unit test file for `ResourceHandler`
      (e.g. `src/app/resource-response-handling/resourceResponseHandler.spec.ts`).
- [ ] Add a test: when `APPSETTING_DEBUG` is set, `returnError` calls the
      logger with the full `apiMessage` detail in the message string.
- [ ] Add a test: when `APPSETTING_DEBUG` is unset, `returnError` calls the
      logger with the generic message (no `apiMessage` interpolation).
- [ ] Add a test: when `APPSETTING_DEBUG` is set, `returnSuccess` calls
      `log.info` (not `log.error`) with the full payload in the message string.
- [ ] Add a test: when `APPSETTING_DEBUG` is unset, `returnSuccess` calls
      `log.info` with the brief message (no payload).
- [ ] Confirm all existing tests still pass after the changes.

## Verification

- [ ] Start the application with `APPSETTING_DEBUG=true` set in `.env` and
      confirm verbose request/response lines appear in the log output from
      `ResourceHandler`.
- [ ] Confirm that no `[ERROR]` log lines are produced for successful
      `200` responses when debug mode is active.
- [ ] Start the application without `APPSETTING_DEBUG` and confirm only
      the brief (non-verbose) log lines appear.
- [ ] Introduce a deliberate typo in `.env` (e.g. `APPSETTING_DEBG=true`)
      and confirm `cleanEnv` throws a startup error, proving the validator works.
