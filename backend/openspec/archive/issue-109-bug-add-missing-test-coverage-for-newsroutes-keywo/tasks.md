# Tasks: Issue #109

## inputValidation.ts — New Validators

- [ ] Add `validateKeyword(raw: unknown, maxLength = 200): string` to `src/app/utils/inputValidation.ts` after `validateLanguage` (after line 56). Include JSDoc. Throw `ValidationError` when trimmed value length exceeds `maxLength`. Return empty string when value is absent.
- [ ] Add `validatePage(raw: unknown): number` to `src/app/utils/inputValidation.ts` after `validateKeyword`. Include JSDoc. Return 1 when absent/empty. Throw `ValidationError` for non-numeric, < 1, or > 100 values.
- [ ] Export both new functions from `inputValidation.ts` (they are already in the same file so no barrel change needed — confirm the existing export pattern covers them).

## newsRoutes.ts — Refactor

- [ ] Update import on line 7 of `src/app/routes/news/newsRoutes.ts` to also import `validateKeyword` and `validatePage` from `../../utils/inputValidation`.
- [ ] Replace the inline `checkKeywords` call (line 45) and `checkPage` call (line 54) with calls to `validateKeyword` and `validatePage` respectively, merged into the existing `try/catch` block that handles `ValidationError` for language (lines 46-53). The keyword and page logic must be inside the same catch so any `ValidationError` from either returns HTTP 400.
- [ ] Delete the `checkKeywords` function (lines 77-83) from `newsRoutes.ts`.
- [ ] Delete the `checkPage` function (lines 94-100) from `newsRoutes.ts`.
- [ ] Confirm the `sep` ternary for the `?` vs `&` separator is preserved correctly when assembling the keyword query param and the page query param after the refactor.

## newsRoutes.test.ts — New Test Cases

- [ ] Add describe block `GET /news/search - keyword and page validation` to `src/app/__tests__/newsRoutes.test.ts` after the existing `GET /news/search - query parameter branches` block.
- [ ] Add test: returns 200 with no keyword (omitted — default empty string path).
- [ ] Add test: returns 400 when keyword is 201 characters (exceeds maxLength).
- [ ] Add test: returns 200 when keyword is exactly 200 characters (boundary).
- [ ] Add test: returns 400 when page is non-numeric string (e.g. "abc").
- [ ] Add test: returns 400 when page is 0 (below minimum).
- [ ] Add test: returns 400 when page is negative (e.g. -5).
- [ ] Add test: returns 400 when page is 101 (exceeds maximum).
- [ ] Add test: returns 200 when page is exactly 100 (upper boundary).

## Verification

- [ ] Run `npm test -- --testPathPattern=newsRoutes` and confirm all tests pass including the new ones.
- [ ] Run `npm test -- --coverage --testPathPattern=newsRoutes` and confirm 100% branch coverage for `src/app/routes/news/newsRoutes.ts`.
- [ ] Run `npm test -- --testPathPattern=inputValidation` (if a test file exists) and confirm `validateKeyword` and `validatePage` are covered, or add a dedicated unit test file `src/app/__tests__/inputValidation.test.ts` with direct validator unit tests.
- [ ] Run full test suite `npm test` and confirm no regressions.
