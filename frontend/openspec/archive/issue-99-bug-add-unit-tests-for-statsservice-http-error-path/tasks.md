# Tasks: Issue #99

## StatsService Tests
- [ ] Add `it('should be created')` guard test to `stats.service.spec.ts`
- [ ] Add `it('getAllCovidStatsPerCountry returns sorted array on 200')` with HttpClientTestingModule flush of valid payload
- [ ] Add `it('getAllCovidStatsPerCountry returns [] on empty 200 response')` with flush of `[]`
- [ ] Add `it('getAllCovidStatsPerCountry returns [] on non-200 status')` flushing a 404 error response
- [ ] Add `it('getAllCovidStatsPerCountry returns [] on HTTP network error')` using `TestRequest.error()`
- [ ] Add `it('setStatsForContinents stores continent data in StatsQuery')` asserting store state after call
- [ ] Add `it('buildChart creates a Chart.js instance with correct type and data')` using a Chart.js constructor mock
- [ ] Add `it('buildChartDatasets returns correctly shaped dataset array')` with known input data
- [ ] Add `it('sortByCounty orders array by county field ascending')` with a small fixture array

## StatsQuery Tests
- [ ] Add `it('should be created')` guard test to `stats.query.spec.ts`
- [ ] Add `it('selectAll returns empty array when store is empty')`
- [ ] Add `it('selectAll returns populated array after store update')`
- [ ] Add `it('selectLoading returns true during active HTTP request')`
- [ ] Add `it('selectError returns error string after failed request')`

## GoogleAnalyticsService Tests
- [ ] Create `src/app/common/providers/googleAnalytics.service.spec.ts`
- [ ] Add `it('should be created')` instantiation test
- [ ] Add smoke test for each primary tracking/event method using a stub for underlying analytics calls

## SEOService Tests
- [ ] Create `src/app/common/services/seo.service.spec.ts`
- [ ] Add `it('should be created')` instantiation test
- [ ] Add smoke test for `setTitle` / `updateTitle` method mocking Angular `Title` service
- [ ] Add smoke test for `updateMetaTags` / `setMetaTags` method mocking Angular `Meta` service

## Coverage Gate
- [ ] Run `ng test --code-coverage` and confirm `StatsService` statement coverage >= 80%
- [ ] Confirm all new tests pass in CI (`run-unit-tests.yml`)
