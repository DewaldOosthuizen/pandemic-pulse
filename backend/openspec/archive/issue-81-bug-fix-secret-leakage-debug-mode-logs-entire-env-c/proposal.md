# BUG: Fix Secret Leakage — Debug Mode Logs Entire .env Config Including API Keys

## Overview

`src/app/server.ts` logs the full `dotenv.config().parsed` object — including
`APPSETTING_NEWS_API_KEY` — whenever `APPSETTING_DEBUG` is truthy. Any logging
sink (Azure App Service log stream, stdout in CI, a log aggregator) will capture
the raw API key in plain text. This violates the principle of secret zero. Debug
flags are commonly enabled during staging or troubleshooting, which increases the
blast radius. The fix restricts debug logging to a safe, explicitly whitelisted
subset of non-sensitive configuration keys.

## Issues

### Issue 1 — Full .env Config Including Secrets Logged on Debug Startup

**File:** `src/app/server.ts` (line 17)

**Problem:**
`JSON.stringify(this.config.parsed)` serialises every key-value pair loaded from
the `.env` file, including `APPSETTING_NEWS_API_KEY` and any other secret that
may be added in future. This log line is emitted to stdout (and any attached log
drain) whenever `APPSETTING_DEBUG` is set, which includes staging deployments and
developer troubleshooting sessions.

**Fix:**

Before:
```typescript
if (process.env.APPSETTING_DEBUG) {
  log.info(() => `App started with debugging enabled: ${JSON.stringify(this.config.parsed)}`);
}
```

After:
```typescript
if (process.env.APPSETTING_DEBUG) {
  const SAFE_KEYS = ['APPSETTING_PORT', 'APPSETTING_ENABLE_CORS', 'APPSETTING_DEBUG'];
  const safeConfig = Object.fromEntries(
    Object.entries(this.config.parsed ?? {}).filter(([k]) => SAFE_KEYS.includes(k))
  );
  log.info(() => `App started with debugging enabled: ${JSON.stringify(safeConfig)}`);
}
```

Only `APPSETTING_PORT`, `APPSETTING_ENABLE_CORS`, and `APPSETTING_DEBUG` are
logged. Any key not in `SAFE_KEYS` — including `APPSETTING_NEWS_API_KEY` — is
silently omitted. Future secrets added to `.env` are excluded by default; they
must be explicitly whitelisted to appear in logs.

### Issue 2 — No Test Coverage for Secret Redaction Behaviour

**File:** `src/app/server.ts` / test suite (no existing test file for server startup)

**Problem:**
There is no unit or integration test asserting that the logged config string does
not contain the value of `APPSETTING_NEWS_API_KEY`. Without this gate, a future
refactor could inadvertently re-introduce full-config logging and no CI check
would catch it.

**Fix:**
Add a test that:
1. Sets `APPSETTING_DEBUG` and a known `APPSETTING_NEWS_API_KEY` in the environment.
2. Instantiates or invokes the debug-log path.
3. Asserts that the log output does NOT contain the API key value.
4. Asserts that the log output DOES contain the safe keys (port, CORS, debug flag).
