# Proposal: Issue #104 — Refactor quoteRoutes Module-Level Scheduler

## Overview

`src/app/routes/quotes/quoteRoutes.ts` calls `setupScheduler()` at module scope (line 19), meaning
the `node-schedule` job starts the moment the module is imported — including during Jest test runs.
This causes timer leaks, makes `jest --forceExit` necessary, and provides no way to stop the job on
server shutdown (SIGTERM). The fix is to remove the bare module-level call, export a `startScheduler`
function so the caller (server.ts) explicitly starts the job after the HTTP server is up, and register
a SIGTERM handler in `server.ts` that cancels the scheduler and gracefully closes the server. With the
side-effect gone, `--forceExit` can be removed from the test script in `package.json`.

## Issues

### Issue 1

**File:** `src/app/routes/quotes/quoteRoutes.ts`
**Problem:** Line 19 calls `setupScheduler()` at module scope. Any `import` or `require` of this
module immediately registers a `node-schedule` job — before Jest can apply mocks. Tests use
`jest.isolateModules` and mock `node-schedule`, but the top-level call fires first in the real
module registry, leaving an open handle. `cancelScheduler()` is exported but cannot cancel a job
that was already created outside the mock boundary.
**Fix:** Remove the bare `setupScheduler()` call on line 19. Export a new `startScheduler()`
function (or rename/repurpose the existing private one) so the scheduler is only started when the
server explicitly calls it after startup. The existing `cancelScheduler()` export remains unchanged
and is called from the new SIGTERM handler in `server.ts`.

Before (line 19):
```typescript
// quoteRoutes.ts — line 19
setupScheduler();   // <-- module-level side-effect
```

After:
```typescript
// quoteRoutes.ts — line 19 removed; new export added
export function startScheduler(): void {
  setupScheduler();
}
```

### Issue 2

**File:** `src/app/server.ts`
**Problem:** `Server.listen()` starts the HTTP server but never starts the quote scheduler and
registers no SIGTERM handler. On Azure App Service restart the process receives SIGTERM; the
`node-schedule` job keeps running until forced termination, risking a data-race on the module-level
`quoteList`/`selectedQuote` state.
**Fix:** In `Server.listen()`, import `startScheduler` and `cancelScheduler` from `quoteRoutes` and
call `startScheduler()` after the HTTP server is listening. Register a `process.on('SIGTERM', ...)`
handler that calls `cancelScheduler()` then closes the HTTP server cleanly.

Before (server.ts listen, lines 41-46):
```typescript
public listen(): void {
  const port = process.env.APPSETTING_PORT ?? 8080;
  this.app.listen(port, () => {
    log.info(() => `App listening on the port ${port}`);
  });
}
```

After:
```typescript
public listen(): void {
  const port = process.env.APPSETTING_PORT ?? 8080;
  const httpServer = this.app.listen(port, () => {
    log.info(() => `App listening on the port ${port}`);
    startScheduler();
    log.info(() => 'Quote scheduler started');
  });

  process.on('SIGTERM', () => {
    log.info(() => 'SIGTERM received — shutting down gracefully');
    cancelScheduler();
    httpServer.close(() => {
      log.info(() => 'HTTP server closed');
      process.exit(0);
    });
  });
}
```

### Issue 3

**File:** `package.json`
**Problem:** The `test` script contains `--forceExit` (line: `"test": "jest --config jest.config.js --coverage --forceExit"`).
This flag was required because the module-level `setupScheduler()` left an open handle after every
test run. It masks open-handle bugs instead of fixing them.
**Fix:** Once the module-level side-effect is removed and the tests confirm no open handles remain,
drop `--forceExit` from the test script.

Before:
```json
"test": "jest --config jest.config.js --coverage --forceExit"
```

After:
```json
"test": "jest --config jest.config.js --coverage"
```

### Issue 4

**File:** `src/app/__tests__/quoteRoutes.test.ts`
**Problem:** The top-level import on line 4 (`import { cancelScheduler } from '../routes/quotes/quoteRoutes'`)
imports the real module before `jest.isolateModules` runs in each test helper, which can register
the scheduler in the outer module scope. The `afterAll` call to `cancelScheduler()` mitigates this
partially, but it only cancels the job from the non-isolated outer import — inner isolated modules
also register a job when the mock is not in effect at that outer boundary.
**Fix:** Once the module-level `setupScheduler()` call is removed, the top-level import is safe
(no scheduler is started on import). The `afterAll(() => cancelScheduler())` guard can be kept as
a defensive measure but will be a no-op. No structural change to the test file is required beyond
verifying tests still pass.

### Issue 5

**File:** `src/app/__tests__/quoteRoutes.contract.test.ts`
**Problem:** Same concern as Issue 4 — this file also imports `quoteRoutes` at module scope. With
the module-level side-effect present, the outer import registers a scheduler job before any mock
can be applied.
**Fix:** Same resolution as Issue 4 — verify tests still pass once the module-level call is removed.
No structural change needed.
