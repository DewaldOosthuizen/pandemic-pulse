# Proposal: Replace Deprecated boredapi.com Dependency

## Overview

The `/activity-generator/generate` endpoint hard-codes `www.boredapi.com` as its upstream
activity provider. BoredAPI was officially shut down in 2024; every call now results in a
connection error, permanently breaking this endpoint with a 502/504. The fix is to replace
the dead upstream with `bored-but-wired` (https://bored-but-wired.onrender.com), a
community-maintained, API-compatible fork that exposes the same `/api/activity` path and
`participants`/`type` query parameters — requiring only a `basePath` constant swap, a test
mock URL update, and a README documentation refresh.

## Issues

### Issue 1

**File:** `src/app/routes/activityGenerator/activityGeneratorRoutes.ts`

**Problem:** Line 10 sets `basePath = 'www.boredapi.com'`. The domain no longer resolves;
every call to `https://www.boredapi.com/api/activity` throws a connection error and the
route always responds 502/504.

**Fix:** Replace `basePath` with the new provider host:

Before (line 10):
```typescript
const basePath = 'www.boredapi.com';
```

After:
```typescript
const basePath = 'bored-but-wired.onrender.com';
```

The URL construction on line 23 (`https://${basePath}/api/activity?participants=${participants}`)
and the optional `&type=` append on line 35 remain unchanged — the replacement API is
parameter-compatible.

### Issue 2

**File:** `src/app/__tests__/activityGeneratorRoutes.test.ts`

**Problem:** The test file mocks `getJson` but several `toHaveBeenCalledWith` assertions
(line 28) check that the upstream URL contains `participants=1`. These pass today only because
the mock intercepts before any real HTTP call is made. However, if any future assertion checks
the full upstream URL string, it will fail unless the mock expectation reflects the new host.
Additionally, if a URL-matching spy is ever added, the old host would cause a false positive.

**Fix:** Add a URL host assertion in the default-participants test to lock in the new host, so
any future regression on the `basePath` is caught immediately:

Before (line 28):
```typescript
expect(mockGetJson).toHaveBeenCalledWith(expect.stringContaining('participants=1'));
```

After:
```typescript
expect(mockGetJson).toHaveBeenCalledWith(
  expect.stringContaining('bored-but-wired.onrender.com')
);
expect(mockGetJson).toHaveBeenCalledWith(expect.stringContaining('participants=1'));
```

### Issue 3

**File:** `README.md`

**Problem:** Two locations reference the dead domain:
- Line 38: inline route-to-upstream mapping table lists `www.boredapi.com`
- Line 60: third-party integrations list links to `https://www.boredapi.com`

**Fix:**

Before (line 38):
```
activityGenerator/ www.boredapi.com
```

After:
```
activityGenerator/ bored-but-wired.onrender.com
```

Before (line 60):
```markdown
- [www.boredapi.com](https://www.boredapi.com) — Activity suggestions
```

After:
```markdown
- [bored-but-wired](https://bored-but-wired.onrender.com) — Activity suggestions (community-maintained BoredAPI fork)
```
