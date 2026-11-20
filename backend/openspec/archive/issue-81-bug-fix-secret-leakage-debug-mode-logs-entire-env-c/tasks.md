# Tasks: BUG Fix Secret Leakage — Debug Mode Logs Entire .env Config Including API Keys

## Security Fix

- [ ] In `src/app/server.ts` constructor (line 16-18), replace the unconditional
      `JSON.stringify(this.config.parsed)` log with a `SAFE_KEYS` allowlist filter
      that retains only `APPSETTING_PORT`, `APPSETTING_ENABLE_CORS`, and
      `APPSETTING_DEBUG` before serialising to the log message.
- [ ] Confirm that `APPSETTING_NEWS_API_KEY` and any other secret keys are NOT
      present in the resulting `safeConfig` object that is logged.
- [ ] Verify the fix compiles cleanly (`tsc --noEmit`) with no new TypeScript errors.

## Test Coverage

- [ ] Create a test file (e.g. `src/app/server.spec.ts` or equivalent in the project
      test directory) that covers the debug-log redaction path.
- [ ] Test asserts that when `APPSETTING_DEBUG` is truthy and
      `APPSETTING_NEWS_API_KEY=test-secret-value` is present, the logged string
      does NOT contain `test-secret-value`.
- [ ] Test asserts that the logged string DOES contain the safe keys
      (`APPSETTING_PORT`, `APPSETTING_ENABLE_CORS`, `APPSETTING_DEBUG`).
- [ ] Test asserts that when `APPSETTING_DEBUG` is falsy, no config log line is
      emitted at all.
- [ ] Ensure the new tests pass in CI (`npm test` or equivalent).

## Documentation / Hardening

- [ ] Add an inline comment above `SAFE_KEYS` in `server.ts` explaining the
      allowlist pattern and that secrets must never be added to it.
- [ ] Rotate `APPSETTING_NEWS_API_KEY` in all environments where debug mode was
      previously enabled (out-of-band, manual step — not a code change).
