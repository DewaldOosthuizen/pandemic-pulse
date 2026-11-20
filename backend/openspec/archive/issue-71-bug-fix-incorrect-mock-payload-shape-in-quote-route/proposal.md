# Proposal: Fix incorrect mock payload shape in quote route tests

## Problem

The quote route (`quoteRoutes.ts`) was migrated from `api.quotable.io` to ZenQuotes.
The two APIs return different payload shapes:

- Quotable (old): `{ results: [{ content: string; author: string }] }`
- ZenQuotes (current): `Array<{ q: string; a: string; h?: string }>`

The production code in `fetchAndCacheQuotes` (quoteRoutes.ts, line 38) guards
against non-array bodies:

```typescript
// quoteRoutes.ts — lines 38-44
if (!Array.isArray(body) || body.length === 0) {
  throw new Error('Unexpected response structure from ZenQuotes');
}
quoteList = body.map((q) => ({
  text: q.q,
  author: q.a || 'Unknown',
}));
```

If the test mocks resolved with the old Quotable shape `{ results: [...] }`, the
`!Array.isArray(body)` check would throw, meaning every HTTP 200 assertion was
silently exercising the 502 error path. A real regression in quote caching logic
would remain invisible to CI.

## Current State (as of analysis)

After inspecting `src/app/__tests__/quoteRoutes.test.ts` at the time this spec
was written, the mock payloads already use the ZenQuotes array shape in the main
test cases (lines 78-108). However the full test suite must be run and verified
to confirm:

1. All tests pass (0 failures, 0 false-positives).
2. The "returns 200 with mocked upstream results" test actually reaches the
   success path (not the catch block).
3. The warm-cache test (`getJsonMock` called exactly once) is verified correct.
4. The 502 non-array guard test exists and is exercised correctly.

## Solution

### File: src/app/__tests__/quoteRoutes.test.ts

Ensure all `makeTestContext` and `makeTestContextWithMockRef` calls use the
ZenQuotes array shape.

BEFORE (wrong — old Quotable API shape):
```typescript
// Line ~78 (original incorrect form)
makeTestContext({ results: [{ content: 'Test quote', author: 'Author' }] });
```

AFTER (correct — ZenQuotes shape):
```typescript
// Line 78-80
makeTestContext([
  { q: 'Test quote', a: 'Author' },
]);
```

All test scenarios and their required mock payloads:

| Test                                          | Mock payload                          | Expected status |
|-----------------------------------------------|---------------------------------------|-----------------|
| returns 200 with mocked upstream results      | `[{ q: 'Test quote', a: 'Author' }]`  | 200             |
| returns 502 when upstream rejects (JSON error)| Error thrown                          | 502             |
| returns 502 when upstream emits network error | Error thrown                          | 502             |
| returns 200 from warm cache                   | `[{ q: 'Cached', a: 'X' }]`          | 200             |
| returns 200 when upstream omits author        | `[{ q: 'Anonymous wisdom' }]`         | 200             |
| returns 502 when body is not a quote array    | `{ status: 'error' }` (plain object)  | 502             |
| scheduler callback swallows error             | `getJson` rejects with Error          | n/a             |

### File: src/app/routes/quotes/quoteRoutes.ts

No production code changes required. The guard at line 38 and the mapping logic
at lines 41-44 are correct for the ZenQuotes contract. This file is listed only
for reference.

## Acceptance Criteria

- All `makeTestContext` / `makeTestContextWithMockRef` calls use `Array<{ q, a }>` payloads.
- The "returns 200 with mocked upstream results" test (line 77) reaches the success path.
- The "returns 200 from warm cache" test (line 98) asserts `getJsonMock` called exactly once.
- A test exists asserting that a non-array body (e.g. `{}`) returns HTTP 502.
- `npm test` passes with 0 failures after changes.
