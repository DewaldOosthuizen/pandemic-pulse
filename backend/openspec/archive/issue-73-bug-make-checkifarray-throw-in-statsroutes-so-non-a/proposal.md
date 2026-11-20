# Issue 73 — Make checkIfArray Throw So Non-Array Upstream Responses Return 502

## Overview

The utility function `checkIfArray` in `src/app/routes/stats/statsRoutes.ts` silently
logs an error when the upstream `disease.sh` API returns a non-array body, but never
throws or signals a failure to the caller. The three routes that use it — `/country`,
`/historical`, and `/continents` — each proceed to call `ResourceHandler.returnSuccess`
and return HTTP 200 with the malformed payload. This violates HTTP semantics: the client
receives an apparently successful response with corrupted data, making failures from
upstream API contract changes (e.g. rate-limit error objects like `{ "message": "Too many
requests" }`) effectively invisible. The Angular/Ionic frontend will fail with a
JavaScript runtime error on the corrupt body. The existing test suite even documents
the broken behaviour with the comment "checkIfArray only logs".

The fix is minimal: rename `checkIfArray` to a TypeScript assertion function `assertArray`
that throws when the body is not an array. The existing catch blocks in all three routes
already map non-timeout errors to 502, so no route-handler logic needs to change beyond
updating the call-site names and asserting the new error behaviour in tests.

## Issues

### Issue 1 — checkIfArray does not throw on non-array body

**File:** `src/app/routes/stats/statsRoutes.ts` (lines 119–123)

**Problem:**
`checkIfArray` only logs. The caller receives no signal and proceeds to return 200 with
a corrupt, non-array payload. Any object returned by an upstream error or contract change
is forwarded as a success response.

**Fix:**
```typescript
// Before (lines 119-123)
function checkIfArray(data: any) {
  if (!Array.isArray(data)) {
    log.error(() => `Response is not of type array: ${JSON.stringify(data)}`);
  }
}

// After
function assertArray(data: unknown, context: string): asserts data is unknown[] {
  if (!Array.isArray(data)) {
    log.error(() => `${context}: upstream returned non-array: ${JSON.stringify(data)}`);
    throw new Error(`Unexpected upstream response shape for ${context}`);
  }
}
```

### Issue 2 — /country call site does not propagate non-array failure

**File:** `src/app/routes/stats/statsRoutes.ts` (line 55)

**Problem:**
`checkIfArray(body)` is called but its failure (currently only a log) is swallowed.
After the fix to Issue 1 the function name and signature change; the call site must
be updated to use `assertArray` with a context label.

**Fix:**
```typescript
// Before (line 55)
checkIfArray(body);

// After
assertArray(body, '/country');
```

### Issue 3 — /historical call site does not propagate non-array failure

**File:** `src/app/routes/stats/statsRoutes.ts` (line 87)

**Problem:**
Same as Issue 2 — `checkIfArray(body)` is called without effect.

**Fix:**
```typescript
// Before (line 87)
checkIfArray(body);

// After
assertArray(body, '/historical');
```

### Issue 4 — /continents call site does not propagate non-array failure

**File:** `src/app/routes/stats/statsRoutes.ts` (line 105)

**Problem:**
Same as Issue 2 — `checkIfArray(body)` is called without effect.

**Fix:**
```typescript
// Before (line 105)
checkIfArray(body);

// After
assertArray(body, '/continents');
```

### Issue 5 — Tests assert 200 instead of 502 for non-array upstream responses

**File:** `src/app/__tests__/statsRoutes.test.ts` (lines 60–65, 83–87, 117–121)

**Problem:**
Three tests explicitly document the broken behaviour with the comment
"checkIfArray only logs" and assert `res.status` is 200 for a non-array body.
After the fix these tests will fail unless updated to assert 502.

**Fix:**
```typescript
// Before — /country (lines 60-65)
it('returns 200 even when upstream body is not an array (checkIfArray only logs)', async () => {
  mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: { message: 'not an array' } });
  const res = await request(app).get('/stats/country');
  // checkIfArray logs but does NOT throw — route still returns 200
  expect(res.status).toBe(200);
});

// After
it('returns 502 when upstream body is not an array', async () => {
  mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: { message: 'not an array' } });
  const res = await request(app).get('/stats/country');
  expect(res.status).toBe(502);
});
```

Apply the same transformation to the equivalent tests for `/historical` (lines 83–87)
and `/continents` (lines 117–121).
