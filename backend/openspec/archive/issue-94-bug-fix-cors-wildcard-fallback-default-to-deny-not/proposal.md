## Overview

When `APPSETTING_ENABLE_CORS=true` but `APPSETTING_CORS_ORIGINS` is not set, the CORS `origin`
option falls back to `'*'`, silently permitting cross-origin requests from any domain. This is an
insecure default on a named, deployed Azure Web App. The fix replaces the wildcard fallback with
`false` (deny all cross-origin requests) and updates the README to document this secure default.

## Issues

### Issue 1

**File:** `src/app/server.ts`
**Problem:** Line 61 — the ternary fallback `': '*'` allows any origin when `APPSETTING_CORS_ORIGINS`
is unset. Although `credentials: false` currently mitigates the worst-case scenario, the wildcard
is a latent security defect that would immediately become critical if credentials were ever enabled.
**Fix:** Replace `'*'` with `false` so that all cross-origin requests are blocked unless explicit
origins are configured.

Before:
```typescript
origin: process.env.APPSETTING_CORS_ORIGINS
  ? process.env.APPSETTING_CORS_ORIGINS.split(',').map(o => o.trim())
  : '*',
```

After:
```typescript
origin: process.env.APPSETTING_CORS_ORIGINS
  ? process.env.APPSETTING_CORS_ORIGINS.split(',').map(o => o.trim())
  : false,  // deny all cross-origin requests when origins not configured
```

### Issue 2

**File:** `README.md`
**Problem:** The env-var table documents `APPSETTING_CORS_ORIGINS` as optional with no stated
default, giving operators no indication of the secure-default behaviour.
**Fix:** Add a note to the `APPSETTING_CORS_ORIGINS` row: "If omitted while CORS is enabled,
all cross-origin requests are blocked (`origin: false`)."
