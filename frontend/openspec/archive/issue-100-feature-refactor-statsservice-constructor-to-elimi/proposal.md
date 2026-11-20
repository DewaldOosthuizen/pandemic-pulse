# Proposal: Refactor StatsService Constructor — Remove Eager HTTP Side-Effect

## Overview

StatsService is provided at root scope and its constructor unconditionally calls
`this.setStatsForContinents()`, firing an HTTP request at DI instantiation time before any
component has rendered. This is a constructor side-effect anti-pattern: it makes every unit
test that touches StatsService require a `flushConstructorRequest()` workaround, it couples
network timing to DI resolution order, and it prevents any lazy-loaded consumer from deferring
the call. The proposed fix adopts Option A (lazy initialisation): the constructor is emptied of
HTTP calls and an explicit `init(): void` method is exposed instead. The first consuming
component — `ContinentStatsComponent` — calls `this.statsService.init()` in its `ngOnInit`,
preserving the existing UX while eliminating the structural smell and simplifying the test suite.

## Issues

### Issue 1

**File:** `src/app/stats/service/stats.service.ts`

**Problem:** Line 29 — `this.setStatsForContinents()` is called directly inside the constructor.
Every time Angular's DI container resolves `StatsService` (including during every `TestBed`
setup) an HTTP request is fired unconditionally, before any component has requested data.
This violates the principle that constructors should only perform dependency assignment and
lightweight field initialisation.

**Fix:** Remove the `this.setStatsForContinents()` call from the constructor body. Add a new
public `init(): void` method that guards against redundant re-loading using
`statsQuery.selectLoaded()`, then delegates to `setStatsForContinents()`. Add a brief JSDoc
comment on `init()` explaining the lazy-initialisation strategy.

Before:
```typescript
constructor(
  private readonly http: HttpClient,
  private readonly appHttp: AppHttpService,
  private readonly statsQuery: StatsQuery
) {
  this.setStatsForContinents();   // <-- eager HTTP side-effect
}
```

After:
```typescript
constructor(
  private readonly http: HttpClient,
  private readonly appHttp: AppHttpService,
  private readonly statsQuery: StatsQuery
) {
  // No HTTP calls here. Data loading is deferred to init() so that
  // the service can be injected without triggering network activity.
}

/**
 * Lazy initialisation — call once from the first component that needs continent data
 * (e.g. ContinentStatsComponent.ngOnInit). Guards against duplicate loads.
 */
init(): void {
  this.statsQuery.selectLoaded().pipe(take(1)).subscribe(loaded => {
    if (!loaded) {
      this.setStatsForContinents();
    }
  });
}
```

### Issue 2

**File:** `src/app/stats/components/continent-stats/continent-stats.component.ts`

**Problem:** `ContinentStatsComponent` is the primary consumer of continent data. It already
calls `this.statsService.continentStats$` in `ngOnInit` to subscribe to results, but it relies
on the constructor side-effect in `StatsService` to have already triggered the HTTP load. Once
the side-effect is removed, no code path will initiate the load unless the component explicitly
does so.

**Fix:** Add a call to `this.statsService.init()` at the start of `ngOnInit`, before
`this.getStatsForContinents()`. This makes the data-loading intent explicit at the component
level — the component that owns the feature is responsible for triggering it.

Before:
```typescript
ngOnInit() {
  this.getStatsForContinents();
}
```

After:
```typescript
ngOnInit() {
  // Trigger lazy load of continent stats. init() is idempotent — safe to call here.
  this.statsService.init();
  this.getStatsForContinents();
}
```

### Issue 3

**File:** `src/app/stats/service/stats.service.spec.ts`

**Problem:** Lines 19-22 and line 50 — the `flushConstructorRequest()` helper exists solely to
satisfy the HTTP request fired by the constructor. It must be called in every `beforeEach` block
before any test-specific setup can proceed. This is test scaffolding noise forced by the
constructor side-effect, not meaningful test logic. If the workaround is forgotten or misplaced,
tests fail with misleading "unexpected request" errors from `HttpTestingController.verify()`.

**Fix:** Remove the `flushConstructorRequest()` helper function and its invocation in
`beforeEach`. Update any tests that explicitly verify the `setStatsForContinents()` behaviour
to call `service.setStatsForContinents()` directly (they already do this in their own bodies).
Add a test for the new `init()` method verifying it calls `setStatsForContinents()` when
`selectLoaded` returns `false`, and that it does NOT trigger an HTTP call when `selectLoaded`
returns `true`.
