# Enable strictNullChecks in the backend tsconfig

## Overview

`backend/tsconfig.json` compiles the backend with `strict: true` and
`noImplicitAny: true`, and the source currently builds with zero errors. Because
`strict` is a meta-flag that already implies `strictNullChecks`, the null and
undefined checks this change is named for are already active: enabling
`strictNullChecks` explicitly is a no-op on top of it, and `null`/`undefined` are
not being silently widened into every type today.

The options that are genuinely disabled are the two hygiene flags,
`noUnusedLocals` (line 36) and `noUnusedParameters` (line 37). This change enables
those two, and enables `strictNullChecks` explicitly so the effective compiler
setting is written down in the file rather than inferred from `strict`. It then
fixes the three `TS6133` diagnostics the two hygiene flags surface in
`backend/src`.

`noImplicitReturns` (line 38) stays commented out and is not part of this change.

## Issues

### Issue 1 — `backend/tsconfig.json` leaves `strictNullChecks` implicit and two hygiene flags disabled

**File:** `backend/tsconfig.json`

**Problem:** The configuration advertises `strict: true`, which already implies
`strictNullChecks`, so the null checks this change is named for are in effect today
— but only implicitly, never written down. What the file genuinely leaves disabled
are the two hygiene flags, `noUnusedLocals` (line 36) and `noUnusedParameters`
(line 37): unused locals and unused handler parameters pass without any diagnostic.

**Current state (verified against this checkout):**

- `strict: true` (line 26) is active and implies `strictNullChecks`,
  `noImplicitAny`, `strictFunctionTypes`, `strictBindCallApply`,
  `strictPropertyInitialization`, `noImplicitThis` and `alwaysStrict`.
  `npx tsc --noEmit --strictNullChecks` on the unchanged source reports zero errors,
  confirming null checking was already in effect and that this option alone would
  add nothing.
- `noImplicitAny: true` (line 27) and `noFallthroughCasesInSwitch: true` (line 39) are active.
- `noImplicitReturns: true` (line 38) is commented out and stays commented out.
- `noUnusedLocals: true` (line 36) and `noUnusedParameters: true` (line 37) are
  commented out. These are the options this change enables.

**Fix:** enable `noUnusedLocals` and `noUnusedParameters`, and enable
`strictNullChecks` explicitly. Only these three options change:

```diff
-    // "strictNullChecks": true,              /* Enable strict null checks. */
+    "strictNullChecks": true,                 /* Enable strict null checks. */
-    // "noUnusedLocals": true,                /* Report errors on unused locals. */
-    // "noUnusedParameters": true,            /* Report errors on unused parameters. */
+    "noUnusedLocals": true,                   /* Report errors on unused locals. */
+    "noUnusedParameters": true,               /* Report errors on unused parameters. */
```

The other strict options stay commented out: `strict: true` already applies them,
so re-listing them would misrepresent the file as changing them. `noImplicitReturns`
is not enabled and is not in scope for this change.

### Issue 2 — follow-up pass: fix the errors the new flags report

**File:** `backend/src/app/restRoutes.ts`

**Additional files:** `backend/src/app/__tests__/httpClient.test.ts`,
`backend/src/app/__tests__/server.test.ts`

**Problem:** with `noUnusedLocals` and `noUnusedParameters` enabled, `tsc` reports
exactly three `TS6133` diagnostics, all unused parameters:

| Location | Declaration | Cause |
| --- | --- | --- |
| `backend/src/app/restRoutes.ts:20` | `res` in `restRouter.use('/', (req, res, next) => {` | the logging middleware never touches the response |
| `backend/src/app/__tests__/httpClient.test.ts:17` | `ms: number` in `jest.fn((ms: number, cb: () => void) => {` | the timeout mock ignores the timeout value |
| `backend/src/app/__tests__/server.test.ts:12` | `err: any` in the four-argument error middleware | the test asserts the response only, never the error |

There are no `strictNullChecks` errors to fix — that check was already active via
`strict: true`, and `--strictNullChecks` alone reports zero diagnostics. There are
no unused *locals* either (`--noUnusedLocals` alone reports zero). The three
`TS6133` entries above are the complete set of errors added by enabling the flags;
a clean run with all three options enabled produces exactly these three and nothing else.

**Fix:** rename each unused parameter with an underscore prefix, the convention this
codebase already uses (`_req` and `_next` appear at the same sites). The underscore
prefix is also what `eslint`'s `argsIgnorePattern: '^_'` requires, so the rename
keeps `npm run lint` clean. No `!` non-null assertions are needed or permitted.

- `backend/src/app/restRoutes.ts:20` → `restRouter.use('/', (req, _res, next) => {`
- `backend/src/app/__tests__/httpClient.test.ts:17` → `jest.fn((_ms: number, cb: () => void) => {`
- `backend/src/app/__tests__/server.test.ts:12` → `(_err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {`

No runtime behaviour changes: no parameter is removed, no signature shape changes,
and the logic at each site is untouched.

## Acceptance criteria

- AC-1: `backend/tsconfig.json` enables `strictNullChecks`, `noUnusedLocals` and
  `noUnusedParameters`, and `cd backend && npm run build` (tsc) exits 0 with no errors,
  including no `strictNullChecks` diagnostics.
- AC-2: the change introduces no new `!` non-null assertions in `backend/src`.