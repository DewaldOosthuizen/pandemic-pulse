# Tasks: Issue #100

## StatsService — Constructor Cleanup

- [ ] Remove the `this.setStatsForContinents()` call from the `StatsService` constructor body (stats.service.ts line 29)
- [ ] Import `take` from `rxjs/operators` in stats.service.ts (needed by the guard inside `init()`)
- [ ] Add public `init(): void` method to `StatsService` that reads `statsQuery.selectLoaded()` via `pipe(take(1))` and calls `setStatsForContinents()` only when not already loaded
- [ ] Add a JSDoc comment on `init()` explaining the lazy-initialisation strategy and its intended caller

## ContinentStatsComponent — Explicit Init Call

- [ ] Add `this.statsService.init()` at the top of `ContinentStatsComponent.ngOnInit()` before `this.getStatsForContinents()` (continent-stats.component.ts line 48)
- [ ] Add an inline comment in `ngOnInit` stating that `init()` is idempotent and safe to call on every lifecycle hook

## Test Suite — Remove flushConstructorRequest Workaround

- [ ] Delete the `flushConstructorRequest()` helper function from stats.service.spec.ts (lines 19-22)
- [ ] Remove the `flushConstructorRequest()` call from the `beforeEach` block (stats.service.spec.ts line 50)
- [ ] Verify that all existing tests still pass without the flush workaround (no unexpected request errors in afterEach `httpMock.verify()`)

## Test Suite — New Tests for init()

- [ ] Add test: `init() triggers setStatsForContinents() when selectLoaded emits false` — configure `statsQuerySpy.selectLoaded` to return `of(false)`, call `service.init()`, expect one `/stats/continents` request, flush it
- [ ] Add test: `init() does NOT trigger an HTTP call when selectLoaded emits true` — configure `statsQuerySpy.selectLoaded` to return `of(true)`, call `service.init()`, expect no `/stats/continents` request via `httpMock.expectNone()`

## Documentation / Comments

- [ ] Confirm the chosen pattern (Option A — lazy init via explicit component call) is referenced in a one-line comment inside `StatsService.init()` for future maintainers
