# Tasks: Issue #104

## quoteRoutes Refactor

- [ ] Remove the bare `setupScheduler()` call at module scope (line 19 of `src/app/routes/quotes/quoteRoutes.ts`)
- [ ] Add an exported `startScheduler()` function to `src/app/routes/quotes/quoteRoutes.ts` that delegates to the private `setupScheduler()`, making scheduler startup explicit and caller-controlled
- [ ] Verify that `cancelScheduler()` still correctly cancels the job started via `startScheduler()`

## Server Wiring

- [ ] In `src/app/server.ts`, import `startScheduler` and `cancelScheduler` from `./routes/quotes/quoteRoutes`
- [ ] In `Server.listen()`, capture the return value of `this.app.listen(...)` as `httpServer`
- [ ] Call `startScheduler()` inside the `listen` callback (after the HTTP server is up) and log that the scheduler has started
- [ ] Register `process.on('SIGTERM', ...)` inside `Server.listen()` to call `cancelScheduler()`, then `httpServer.close()`, then `process.exit(0)` — log entry and exit of each step

## package.json

- [ ] Remove the `--forceExit` flag from the `test` script in `package.json` after confirming no open handles remain

## Test Verification

- [ ] Run `npm test` (without `--forceExit`) and confirm all existing quote route tests pass and Jest exits cleanly with no open-handle warnings
- [ ] Confirm `src/app/__tests__/quoteRoutes.test.ts` requires no structural changes — the `afterAll(() => cancelScheduler())` guard can remain as a defensive no-op
- [ ] Confirm `src/app/__tests__/quoteRoutes.contract.test.ts` requires no structural changes and still passes
