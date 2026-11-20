## Overview
`StatsService` is the most-connected node in the application graph (28 edges) and is the backbone of the data layer, yet its spec file contains no `it(...)` test cases — only setup boilerplate. Chart-building methods (`buildChart`, `buildChartDatasets`) and all HTTP error paths have zero coverage, giving the CI pipeline a false-green badge. This changeset adds meaningful `it` blocks to `stats.service.spec.ts` and `stats.query.spec.ts`, and creates missing spec files for `SEOService` and `GoogleAnalyticsService` (both high-connectivity nodes with no existing coverage).

## Issues

### Issue 1
**File:** `src/app/stats/service/stats.service.spec.ts`
**Problem:** The spec file contains `TestBed` setup and `afterEach` teardown but zero `it(...)` test cases, meaning all public methods (`getAllCovidStatsPerCountry`, `buildChart`, `buildChartDatasets`, `setStatsForContinents`, `sortByCounty`) have no assertions and HTTP error paths are completely untested.
**Fix:** Add at least 8 `it` blocks covering the happy path (200 response), empty payload, non-200 status, and HTTP error (network failure) for `getAllCovidStatsPerCountry`; add smoke tests for `buildChart` and `buildChartDatasets` using a Chart.js mock; add a test for `setStatsForContinents` verifying it stores continent data in the `StatsQuery` store.

### Issue 2
**File:** `src/app/stats/query/stats.query.spec.ts`
**Problem:** The query spec file exists but lacks `it` blocks for the store selectors under load, error, and empty states, meaning store derivations are never validated.
**Fix:** Add `it` blocks that initialise the Akita store with known state and assert each selector (`selectAll`, `selectLoading`, `selectError`) returns the expected value for loaded, loading, error, and empty states.

### Issue 3
**File:** `src/app/common/providers/googleAnalytics.service.ts`
**Problem:** No spec file exists for `GoogleAnalyticsService` (21 edges in the graph), leaving instantiation and primary tracking methods completely untested.
**Fix:** Create `src/app/common/providers/googleAnalytics.service.spec.ts` with a "should be created" test and smoke tests for the primary tracking/event methods, using a stub for the underlying analytics calls.

### Issue 4
**File:** `src/app/common/services/seo.service.ts`
**Problem:** No spec file exists for `SEOService` (27 edges in the graph), leaving meta-tag and title update logic completely untested.
**Fix:** Create `src/app/common/services/seo.service.spec.ts` with a "should be created" test and smoke tests for the primary `updateMetaTags` / `setTitle` methods, mocking Angular's `Meta` and `Title` services.
