# Tasks: Issue #59 — Fix unsanitized query parameters (SSRF / injection)

## New Utility Module

- [ ] Create `src/app/utils/inputValidation.ts`
- [ ] Define `ValidationError` class extending `Error` with name `'ValidationError'`
- [ ] Implement `validateCountry(raw: unknown): string` — rejects values not matching `/^[a-zA-Z]{2,50}$/`, throws `ValidationError`
- [ ] Implement `validateDays(raw: unknown, min = 1, max = 3650): number` — parses integer, rejects NaN or out-of-range, throws `ValidationError`
- [ ] Implement `validateLanguage(raw: unknown): string` — checks against `LANGUAGE_ALLOWLIST`, throws `ValidationError`; export `LANGUAGE_ALLOWLIST` constant
- [ ] Implement `validateParticipants(raw: unknown, min = 1, max = 8): number` — parses integer, rejects NaN or out-of-range, throws `ValidationError`
- [ ] Implement `validateActivityType(raw: unknown): string` — checks against `ACTIVITY_TYPE_ALLOWLIST`, throws `ValidationError`; export `ACTIVITY_TYPE_ALLOWLIST` constant
- [ ] Export all validators and error class from the module

## statsRoutes.ts

- [ ] Import `validateCountry`, `validateDays`, `ValidationError` from `../../utils/inputValidation`
- [ ] In the `/historical` handler, call `validateCountry(req.query.country)` before URL construction
- [ ] In the `/historical` handler, call `validateDays(req.query.days)` before URL construction
- [ ] Wrap both calls in a try/catch; return `res.status(400)` with `ResourceHandler.returnError` on `ValidationError`
- [ ] Replace raw interpolation with `encodeURIComponent(country)` and the validated integer `days` in the URL template

## newsRoutes.ts

- [ ] Import `validateLanguage`, `ValidationError` from `../../utils/inputValidation`
- [ ] Rewrite `checkLanguage` to call `validateLanguage` and throw on invalid input (remove silent pass-through)
- [ ] Apply `encodeURIComponent` to the validated language value inside `checkLanguage`
- [ ] Wrap `checkLanguage` call in the `/search` handler with try/catch; return HTTP 400 on `ValidationError`
- [ ] Rewrite `checkPage` to parse `page` as a positive integer; default to 1 if NaN or less than 1 (no throw needed — safe default is acceptable)

## activityGeneratorRoutes.ts

- [ ] Import `validateParticipants`, `validateActivityType`, `ValidationError` from `../../utils/inputValidation`
- [ ] Replace raw `req.query.participants` interpolation with `validateParticipants(req.query.participants)`; return HTTP 400 on `ValidationError`
- [ ] Fix bug: replace `req.query.language` with `req.query.type` in the `type` branch
- [ ] Validate `req.query.type` with `validateActivityType` before appending; return HTTP 400 on `ValidationError`
- [ ] Apply `encodeURIComponent` to the validated activity type value in the URL

## Unit Tests

- [ ] Create `src/app/utils/inputValidation.spec.ts` (or `.test.ts` matching project convention)
- [ ] Test `validateCountry`: valid two-letter code, valid long name, rejects empty string, rejects numeric string, rejects string with path separators (`/`, `@`, `?`)
- [ ] Test `validateDays`: valid mid-range integer, boundary 1, boundary 3650, rejects 0, rejects negative, rejects non-numeric string, rejects float string
- [ ] Test `validateLanguage`: valid code `'en'`, valid code `'zh'`, rejects `'xx'`, rejects empty string, rejects mixed-case that normalises to valid (ensure toLowerCase handling)
- [ ] Test `validateParticipants`: valid 1, valid 8, rejects 0, rejects 9, rejects non-numeric
- [ ] Test `validateActivityType`: valid `'education'`, valid `'cooking'`, rejects `'unknown'`, rejects empty string
- [ ] Test that each validator throws `ValidationError` (not generic `Error`) on invalid input
- [ ] Add integration-level route tests (using supertest or equivalent) for each HTTP 400 path:
  - `GET /stats/historical` with invalid country → 400
  - `GET /stats/historical` with invalid days → 400
  - `GET /news/search` with invalid language → 400
  - `GET /activity/generate` with invalid participants → 400
  - `GET /activity/generate` with invalid type → 400

## Code Review Checks

- [ ] Confirm no `req.query.*` value reaches an upstream URL without passing through a validator
- [ ] Confirm `encodeURIComponent` is applied at every interpolation site for string parameters
- [ ] Confirm integer parameters are used as plain numbers (not re-stringified) so injection via numeric types is impossible
- [ ] Confirm error responses use `ResourceHandler.returnError` consistent with the rest of the codebase
- [ ] Confirm `ValidationError` is not swallowed silently anywhere (no bare `catch {}` blocks)

## Documentation

- [ ] Add JSDoc to each function in `inputValidation.ts` documenting accepted values and thrown errors
- [ ] Update JSDoc on `/historical` route handler to document `country` and `days` validation constraints
- [ ] Update JSDoc on `/search` route handler to document `language` allowlist
- [ ] Update JSDoc on `/generate` route handler to document `participants` range and `type` allowlist
