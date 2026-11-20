# Tasks: Fix incorrect mock payload shape in quote route tests

## Verification

- [ ] Run `npm test` from repo root and capture current pass/fail state as baseline
- [ ] Confirm all 7 tests in `quoteRoutes.test.ts` are listed in the output

## Test File Corrections (src/app/__tests__/quoteRoutes.test.ts)

- [ ] Verify line 78-80: `makeTestContext` call uses `[{ q: 'Test quote', a: 'Author' }]`
- [ ] Verify line 83: assertion checks `{ text: 'Test quote', author: 'Author' }`
- [ ] Verify line 87: `makeTestContext(undefined, new Error(...))` — no payload shape issue
- [ ] Verify line 93: `makeTestContext(undefined, new Error(...))` — no payload shape issue
- [ ] Verify line 99: `makeTestContextWithMockRef` call uses `[{ q: 'Cached', a: 'X' }]`
- [ ] Verify line 107-108: assertions check `{ text: 'Cached', author: 'X' }` and `getJsonMock` called once
- [ ] Verify line 112-113: `makeTestContext` uses `[{ q: 'Anonymous wisdom' }]` (no `a` field)
- [ ] Verify line 117: assertion checks `{ text: 'Anonymous wisdom', author: 'Unknown' }`
- [ ] Verify line 121: `makeTestContext({ status: 'error' })` — plain object triggers 502 guard
- [ ] Verify line 123: assertion checks `res.status` is 502

## Production Code Audit (src/app/routes/quotes/quoteRoutes.ts)

- [ ] Confirm line 38: guard is `!Array.isArray(body) || body.length === 0`
- [ ] Confirm lines 41-44: mapping uses `q.q` for text and `q.a || 'Unknown'` for author
- [ ] Confirm no changes needed to production code

## Final Validation

- [ ] Run `npm test` and confirm 0 failures, 0 skipped tests
- [ ] Confirm "returns 200 with mocked upstream results" test reaches the non-catch branch
  (can verify by temporarily removing the try/catch in the router and confirming test still passes)
- [ ] Confirm "returns 200 from warm cache" asserts `getJsonMock.toHaveBeenCalledTimes(1)`
- [ ] Confirm 502 non-array guard test passes (body `{ status: 'error' }` → 502)
- [ ] Close GitHub issue #71 once all items above are green
