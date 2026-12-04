# Tasks: Issue #3

## Compiler options in `backend/tsconfig.json`

- [ ] Enable `"strictNullChecks": true` at line 28 of `backend/tsconfig.json` (already implied by `strict: true`, so this only makes the effective setting explicit)
- [ ] Enable `"noUnusedLocals": true` at line 36 of `backend/tsconfig.json`
- [ ] Enable `"noUnusedParameters": true` at line 37 of `backend/tsconfig.json`
- [ ] Leave `"noImplicitReturns": true` (line 38) commented out — it is off today and is not part of this change
- [ ] Leave the remaining strict options commented out — `strict: true` already applies them

## Typecheck pass: fix the errors the new flags report (no new `!` assertions)

Baseline on the unchanged source (`cd backend && npm run build`): 0 errors.
`npx tsc --noEmit --noUnusedLocals` alone: 0 errors.
`npx tsc --noEmit --strictNullChecks` alone: 0 errors.

- [ ] Enable the three options above, then run `cd backend && npm run build` and record the
      complete error inventory before editing: expect exactly 3 `TS6133` errors and no other diagnostics
- [ ] Fix `src/app/restRoutes.ts:20` — unused `res` in the request-logging middleware:
      `restRouter.use('/', (req, res, next) => {` becomes `restRouter.use('/', (req, _res, next) => {`
- [ ] Fix `src/app/__tests__/httpClient.test.ts:17` — unused `ms` parameter of the mocked
      `setTimeout` callback: `jest.fn((ms: number, cb: () => void) => {` becomes
      `jest.fn((_ms: number, cb: () => void) => {`
- [ ] Fix `src/app/__tests__/server.test.ts:12` — unused `err` parameter of the Express error
      middleware: `(err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {`
      becomes `(_err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {`
- [ ] Re-run `cd backend && npm run build` and confirm the inventory shows the 3 errors added by
      the new flags and 3 removed by the fixes, net 0, with no remaining errors
- [ ] Confirm the fixes introduce no `!` non-null assertion and that no compiler flag was relaxed
      or disabled to make the build pass
- [ ] Confirm no parameter was removed or renamed so that the Express/middleware signature changes,
      and no runtime behaviour at the three sites changes

## Verification

- [ ] `cd backend && npm run build` exits 0 with no type errors after the three fixes
- [ ] `cd backend && npm run lint` passes (the underscore-prefixed names satisfy `argsIgnorePattern: '^_'`)
- [ ] `cd backend && npx jest --config jest.config.js` reports 21 suites / 116 tests passing with no new or skipped tests (use this rather than `npm test`: the 80% coverage threshold reports 0% on a clean tree, pre-existing and unrelated to this change, so `npm test` exits 1 even with all tests green)