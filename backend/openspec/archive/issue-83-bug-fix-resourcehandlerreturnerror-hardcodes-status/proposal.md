# BUG: Fix ResourceHandler.returnError hardcodes status 500 causing body/HTTP-status mismatch

## Overview

`ResourceHandler.returnError` always embeds `status: 500` in the response body regardless of
the HTTP status code the route handler actually sends on the wire. Because all five route files
use the body `status` field as a discriminator — and because the API's response envelope contract
implies the field reflects the real outcome — API consumers consistently receive a misleading 500
for 400 (validation failure), 502 (bad gateway), and 504 (upstream timeout) scenarios. This makes
frontend error handling unreliable and violates the contract the envelope implies.

## Issues

### Issue 1 — returnError hardcodes status 500

**File:** `src/app/resource-response-handling/resourceResponseHandler.ts` (line 12)

**Problem:** The return literal always uses the constant `500`, making the body status field
useless for callers that need to distinguish error classes.

**Fix:**
```typescript
// Before
public static returnError(apiMessage: string, error: any) {
  // ... logging ...
  return { status: 500, message: apiMessage };
}

// After
public static returnError(apiMessage: string, error: any, httpStatus: number = 500) {
  // ... logging unchanged ...
  return { status: httpStatus, message: apiMessage };
}
```

---

### Issue 2 — newsRoutes.ts call sites do not pass httpStatus

**File:** `src/app/routes/news/newsRoutes.ts` (lines 21, 37, 42)

**Problem:** Three `returnError` calls omit the status argument, so the hardcoded 500 fires
even after the signature fix:

- Line 21: validation failure sends HTTP 400 but body says 500.
- Line 37: upstream returns no articles — sends HTTP 500 (intentional); default of 500 keeps this correct, no change needed.
- Line 42: timeout/gateway failure sends HTTP 504 or 502 but body says 500.

**Fix:**
```typescript
// Before (line 21)
return res.status(400).send(ResourceHandler.returnError(e.message, null));
// After
return res.status(400).send(ResourceHandler.returnError(e.message, null, 400));

// Before (line 37) — no change needed; HTTP 500 + default 500 already aligned
res.status(500).send(ResourceHandler.returnError('Failed to retrieve news', body));

// Before (line 42)
res.status(status).send(ResourceHandler.returnError('Failed to retrieve news', err));
// After
res.status(status).send(ResourceHandler.returnError('Failed to retrieve news', err, status));
```

---

### Issue 3 — statsRoutes.ts call sites do not pass httpStatus

**File:** `src/app/routes/stats/statsRoutes.ts` (lines 41, 60, 80, 92, 110)

**Problem:** Five `returnError` calls omit the status argument. Lines 41, 60, 92, and 110
compute a 502/504 status locally but do not forward it to the body. Line 80 sends HTTP 400
for a validation failure but body reports 500.

**Fix:**
```typescript
// Before (line 41)
res.status(status).send(ResourceHandler.returnError('Failed to retrieve global stats', err));
// After
res.status(status).send(ResourceHandler.returnError('Failed to retrieve global stats', err, status));

// Same pattern applied to lines 60, 92, 110.

// Before (line 80)
return res.status(400).send(ResourceHandler.returnError(e.message, null));
// After
return res.status(400).send(ResourceHandler.returnError(e.message, null, 400));
```

---

### Issue 4 — vaccineRoutes.ts call site does not pass httpStatus

**File:** `src/app/routes/vaccine/vaccineRoutes.ts` (line 18)

**Problem:** Timeout/gateway error sends HTTP 504 or 502 but body status is 500.

**Fix:**
```typescript
// Before
res.status(status).send(ResourceHandler.returnError('Failed to retrieve vaccine data', err));
// After
res.status(status).send(ResourceHandler.returnError('Failed to retrieve vaccine data', err, status));
```

---

### Issue 5 — activityGeneratorRoutes.ts call sites do not pass httpStatus

**File:** `src/app/routes/activityGenerator/activityGeneratorRoutes.ts` (lines 18, 31, 44)

**Problem:** Two 400 validation call sites and one 502/504 gateway call site omit the status.

**Fix:**
```typescript
// Before (lines 18 and 31 — validation)
return res.status(400).send(ResourceHandler.returnError(e.message, null));
// After
return res.status(400).send(ResourceHandler.returnError(e.message, null, 400));

// Before (line 44 — gateway)
res.status(status).send(ResourceHandler.returnError('Failed to generate activity', err));
// After
res.status(status).send(ResourceHandler.returnError('Failed to generate activity', err, status));
```

---

### Issue 6 — quoteRoutes.ts call site does not pass httpStatus

**File:** `src/app/routes/quotes/quoteRoutes.ts` (line 28)

**Problem:** Hard-wired `res.status(502)` sends HTTP 502 but body says 500.

**Fix:**
```typescript
// Before
res.status(502).send(ResourceHandler.returnError('Failed to retrieve quote', err));
// After
res.status(502).send(ResourceHandler.returnError('Failed to retrieve quote', err, 502));
```

---

### Issue 7 — Tests do not assert body status matches HTTP status

**File:** `src/app/routes/news/newsRoutes.test.ts` and unit/integration test files for all affected routes

**Problem:** The unit test for `returnError` only asserts `status` equals 500 with no explicit
argument. Route integration tests check the HTTP status code but not the body `status` field.
After the signature change the unit test must be updated and new cases added to verify the
optional parameter works. Route tests must be extended to assert `res.body.status` mirrors
the HTTP status in every error scenario.

**Fix:**
```typescript
// Before (resourceResponseHandler.test.ts)
it('returns status 500 with message and no payload', () => {
  const result = ResourceHandler.returnError('fail', new Error('boom'));
  expect(result.status).toBe(500);
});

// After — existing test updated + new parameterised cases added
it('defaults to status 500 when no httpStatus is provided', () => {
  const result = ResourceHandler.returnError('fail', new Error('boom'));
  expect(result.status).toBe(500);
  expect(result.message).toBe('fail');
  expect((result as any).payload).toBeUndefined();
});

it('reflects httpStatus in the body when explicitly provided', () => {
  const result = ResourceHandler.returnError('bad input', null, 400);
  expect(result.status).toBe(400);
  expect(result.message).toBe('bad input');
});

it('reflects 502 in the body when httpStatus is 502', () => {
  const result = ResourceHandler.returnError('gateway error', new Error('oops'), 502);
  expect(result.status).toBe(502);
});

// Route test fix — example from newsRoutes.test.ts
it('returns 504 when upstream request timeout fires', async () => {
  mockGetJson.mockRejectedValueOnce(new Error('Upstream timeout'));
  const res = await request(app).get('/news/search');
  expect(res.status).toBe(504);
  expect(res.body.status).toBe(504); // body must mirror HTTP status
});
// Apply expect(res.body.status).toBe(...) to every error-path test in all route test files.
```
