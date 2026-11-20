# Tasks: Issue 85 — Add Missing Tests for quoteRoutes Scheduler, Stale-Cache, and Upstream-Error Paths

## Source Changes

- [ ] Declare module-level `scheduledJob` variable of type `ReturnType<typeof scheduleJob>` in `src/app/routes/quotes/quoteRoutes.ts` (after line 15)
- [ ] Assign the return value of `scheduleJob(rule, callback)` to `scheduledJob` inside `setupScheduler()` (file: `src/app/routes/quotes/quoteRoutes.ts`, line 62)
- [ ] Export `cancelScheduler()` function that calls `scheduledJob?.cancel()` (file: `src/app/routes/quotes/quoteRoutes.ts`, after `setupScheduler`)
- [ ] Verify `export default router` remains the last statement in `quoteRoutes.ts`

## Test Changes

- [ ] Import `cancelScheduler` from `../routes/quotes/quoteRoutes` at the top of `src/app/__tests__/quoteRoutes.test.ts`
- [ ] Add `afterAll(() => { cancelScheduler(); })` inside the `describe('GET /quotes/inspirational-quotes', ...)` block (file: `src/app/__tests__/quoteRoutes.test.ts`)

## Verification

- [ ] Run `npx jest --testPathPattern=quoteRoutes` and confirm all existing 7 tests still pass
- [ ] Confirm no unhandled rejection warnings appear in the Jest output
- [ ] Confirm Jest exits cleanly (no open handle warnings from `node-schedule`)
- [ ] Check coverage report: `quoteRoutes.ts` line coverage >= 90%
