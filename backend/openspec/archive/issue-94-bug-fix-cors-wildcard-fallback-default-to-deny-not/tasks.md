# Tasks: Issue #94

## Security Fix

- [ ] In `src/app/server.ts` line 61, change the CORS `origin` fallback from `'*'` to `false`

## Tests

- [ ] Update or add a CORS unit/integration test asserting that when `APPSETTING_CORS_ORIGINS`
      is unset and `APPSETTING_ENABLE_CORS=true`, cross-origin requests receive a 403 / no
      `Access-Control-Allow-Origin` header

## Documentation

- [ ] Update `README.md` env-var table row for `APPSETTING_CORS_ORIGINS` to state:
      "If omitted while CORS is enabled, all cross-origin requests are blocked (origin: false)."
