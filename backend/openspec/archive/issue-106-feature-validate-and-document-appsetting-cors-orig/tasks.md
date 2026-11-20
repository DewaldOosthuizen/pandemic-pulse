# Tasks: Issue #106

## Schema — src/app/app.ts

- [ ] Add `num` to the `envalid` import on line 2 alongside the existing `str` and `port`
- [ ] Add `APPSETTING_CORS_ORIGINS: str({ default: '' })` to the `cleanEnv()` schema
- [ ] Add `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS: num({ default: 30_000 })` to the `cleanEnv()` schema

## Documentation — README.md

- [ ] Add a row for `APPSETTING_CORS_ORIGINS` to the environment variable table (type: string, default: `""`, description covering comma-separated origins and the deny-all fallback)
- [ ] Add a row for `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` to the environment variable table (type: number, default: `30000`, description noting the startup validation and timeout effect)

## Verification

- [ ] Run `npm test` and confirm all existing tests pass with no regressions
- [ ] Manually verify that setting `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS=abc` causes `envalid` to print a clear startup error and exit non-zero
- [ ] Manually verify that omitting `APPSETTING_CORS_ORIGINS` still boots successfully with CORS silently disabled (default `""` preserved)
