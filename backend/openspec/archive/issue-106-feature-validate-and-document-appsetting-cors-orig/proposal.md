# Proposal: Issue #106 — Validate and document APPSETTING_CORS_ORIGINS and APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS

## Overview

`src/app/app.ts` validates startup environment variables via `envalid.cleanEnv()`, but two variables
that are actively consumed at runtime — `APPSETTING_CORS_ORIGINS` (read in `server.ts` line 71) and
`APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` (read in `httpClient.ts` line 23) — are absent from the
schema. A misconfigured value therefore only causes a silent misbehaviour at runtime instead of a
fast-fail startup error. Additionally, both variables are missing from the README environment
variable table, leaving operators without the documentation needed to configure the server correctly.
The fix is to add both variables to `cleanEnv()` with appropriate validators and defaults, and to
document them in README.md.

## Issues

### Issue 1

**File:** `src/app/app.ts`
**Problem:** `cleanEnv()` on line 4 does not declare `APPSETTING_CORS_ORIGINS` or
`APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS`. A non-numeric value for the timeout (e.g. `"3O000"`) or
an absent origins string will not trigger a startup error; the server boots silently with broken
behaviour.
**Fix:** Add both declarations to the `cleanEnv()` call. Import `num` from `envalid` alongside the
existing `str` and `port` imports. Use `str({ default: '' })` for `APPSETTING_CORS_ORIGINS` and
`num({ default: 30_000 })` for `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS`.

Before (lines 2–9):
```typescript
import { cleanEnv, str, port } from 'envalid';

cleanEnv(process.env, {
  APPSETTING_NEWS_API_KEY: str({ default: '' }),
  APPSETTING_PORT: port({ default: 3000 }),
  APPSETTING_ENABLE_CORS: str({ default: 'false' }),
  APPSETTING_DEBUG: str({ default: 'false' }),
});
```

After:
```typescript
import { cleanEnv, str, port, num } from 'envalid';

cleanEnv(process.env, {
  APPSETTING_NEWS_API_KEY: str({ default: '' }),
  APPSETTING_PORT: port({ default: 3000 }),
  APPSETTING_ENABLE_CORS: str({ default: 'false' }),
  APPSETTING_DEBUG: str({ default: 'false' }),
  APPSETTING_CORS_ORIGINS: str({ default: '' }),
  APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS: num({ default: 30_000 }),
});
```

### Issue 2

**File:** `README.md`
**Problem:** The environment variable table does not include `APPSETTING_CORS_ORIGINS` or
`APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS`. Operators have no reference for the expected type,
default value, or effect of these variables.
**Fix:** Add one row per variable to the environment variable table. Each row must include the
variable name, type, default value, and a plain-English description of its effect.

New rows to add:

| Variable | Type | Default | Description |
|---|---|---|---|
| `APPSETTING_CORS_ORIGINS` | string | `""` | Comma-separated list of allowed CORS origins (e.g. `https://app.example.com,https://admin.example.com`). Empty string disables CORS (all cross-origin requests denied). Only read when `APPSETTING_ENABLE_CORS=true`. |
| `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` | number | `30000` | Milliseconds before an outbound upstream HTTP request is aborted with an `Upstream timeout` error. Must be a valid integer; a non-numeric value causes a startup validation error. |
