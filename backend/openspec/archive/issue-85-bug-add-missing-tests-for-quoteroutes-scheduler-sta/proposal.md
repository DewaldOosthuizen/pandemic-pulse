# Issue 85: Add Missing Tests for quoteRoutes Scheduler, Stale-Cache, and Upstream-Error Paths

## Overview

`quoteRoutes.ts` owns mutable module-level state (`quoteList`, `selectedQuote`, `quoteNumber`) and
a live scheduler that fires at module import time via `setupScheduler()`. This makes `quoteRoutes`
the most isolation-sensitive module in the codebase. The existing test suite (7 tests) already
covers the happy path, the warm-cache path, and the scheduler's error-swallowing behaviour using
`jest.isolateModules`. However, the scheduler job returned by `scheduleJob` is never stored or
exported, so there is no programmatic way for tests to cancel it. While the current `node-schedule`
mock prevents real timers from firing, any future test that imports the real module without mocking
`node-schedule` will leak a live job. Exporting `cancelScheduler()` closes this gap permanently and
satisfies the acceptance criterion that the scheduler can be torn down in `afterAll`.

## Issues

### Issue 1 — No Exported `cancelScheduler()` Function

**File:** `src/app/routes/quotes/quoteRoutes.ts` (lines 57-69)

**Problem:** `setupScheduler()` calls `scheduleJob(rule, callback)` but discards the returned
`schedule.Job` reference. There is no way for tests (or a graceful-shutdown handler) to cancel the
running job. If `node-schedule` is ever imported without being mocked, the job fires real HTTP calls
at midnight in CI and leaks across test suites in parallel Jest workers.

**Fix:**

```typescript
// Before (line 57-69) — job reference is lost
function setupScheduler() {
  const rule = new RecurrenceRule();
  rule.hour = 0;
  rule.minute = 0;

  scheduleJob(rule, async () => {
    try {
      await fetchAndCacheQuotes();
    } catch (err) {
      log.error(() => `Scheduled quote refresh failed: ${err}`);
    }
  });
}

// After — job reference exported for teardown
let scheduledJob: ReturnType<typeof scheduleJob>;

export function cancelScheduler(): void {
  scheduledJob?.cancel();
}

function setupScheduler(): void {
  const rule = new RecurrenceRule();
  rule.hour = 0;
  rule.minute = 0;

  scheduledJob = scheduleJob(rule, async () => {
    try {
      await fetchAndCacheQuotes();
    } catch (err) {
      log.error(() => `Scheduled quote refresh failed: ${err}`);
    }
  });
}
```

### Issue 2 — Test Suite Does Not Call `cancelScheduler()` in `afterAll`

**File:** `src/app/__tests__/quoteRoutes.test.ts` (end of `describe` block, ~line 164)

**Problem:** Although the current tests mock `node-schedule` so no real job fires, there is no
`afterAll` that calls `cancelScheduler()`. If the mock is ever removed, or if a future test imports
the real module, the scheduler will outlive the test suite. The acceptance criterion explicitly
requires this teardown.

**Fix:**

```typescript
// Before — no afterAll teardown
describe('GET /quotes/inspirational-quotes', () => {
  // ... tests
});

// After — scheduler cancelled after all tests
import { cancelScheduler } from '../routes/quotes/quoteRoutes';

describe('GET /quotes/inspirational-quotes', () => {
  afterAll(() => {
    cancelScheduler();
  });

  // ... tests
});
```

Note: because the test file currently uses `jest.isolateModules` per test (each test loads its own
module instance), the `cancelScheduler` import at the top of the file refers to the shared module
instance. The `afterAll` teardown is therefore a belt-and-suspenders guard for the top-level
import, which is the instance that would otherwise accumulate a live scheduler in any non-isolated
test run.
