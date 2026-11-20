# Tasks: Add Unit Tests for StatsService and StatsQuery

## Setup

- [ ] Create file `src/app/stats/service/stats.service.spec.ts` (new file)
- [ ] Create file `src/app/stats/query/stats.query.spec.ts` (new file)
- [ ] Verify `karma.conf.js` / `angular.json` test configuration includes the stats service path

## StatsService — TestBed Scaffolding

- [ ] Import `HttpClientTestingModule` and `HttpTestingController` from `@angular/common/http/testing`
- [ ] Create a `jasmine.SpyObj<StatsQuery>` for all five methods: `setLoaded`, `setResult`, `setError`, `selectResult`, `selectLoaded`
- [ ] Wire `StatsStore` as a real provider (not a spy) so `StatsQuery` can be injected without circular issues
- [ ] In `beforeEach`, flush the constructor-triggered `GET /stats/continents` request after `TestBed.inject(StatsService)` to prevent `afterEach` `httpMock.verify()` failures (see Issue 3 in proposal.md)
- [ ] Add `afterEach(() => httpMock.verify())` to catch unmatched HTTP requests

## StatsService — getAllCovidStatsPerCountry Tests

- [ ] Test: status 200 response returns a sorted `Array<Stats>` (verify first element alphabetically correct) (file: `stats.service.spec.ts`)
- [ ] Test: status 404 (or any non-200) response returns `[]` (file: `stats.service.spec.ts`)
- [ ] Test: HTTP network error propagates through the observable error channel (file: `stats.service.spec.ts`)

## StatsService — getAllCovidStats Tests

- [ ] Test: status 200 returns the `payload` object (file: `stats.service.spec.ts`)
- [ ] Test: non-200 returns a `new Stats()` instance (not null, not undefined) (file: `stats.service.spec.ts`)

## StatsService — getCovidHistoricalStatsForCountry Tests

- [ ] Test: request includes `country` and `days` as query params when `days` is provided (file: `stats.service.spec.ts`)
- [ ] Test: request uses `days=all` when `days` is falsy (0 / null / undefined) (file: `stats.service.spec.ts`)
- [ ] Test: status 200 returns the `payload` (file: `stats.service.spec.ts`)
- [ ] Test: non-200 returns `new Stats()` (file: `stats.service.spec.ts`)

## StatsService — getCovidContinentStats Tests

- [ ] Test: status 200 returns `Array<ContinentStats>` (file: `stats.service.spec.ts`)
- [ ] Test: non-200 returns `[]` (file: `stats.service.spec.ts`)

## StatsService — setStatsForContinents Tests

- [ ] Test: calls `statsQuery.setLoaded(false)` and `statsQuery.setResult(null)` before firing the HTTP request (file: `stats.service.spec.ts`)
- [ ] Test: on success, calls `setResult(sortedContinents)` then `setLoaded(true)` (file: `stats.service.spec.ts`)
- [ ] Test: on HTTP error, calls `statsQuery.setError('Failed to get stats for continents')` and `statsQuery.setLoaded(true)` (file: `stats.service.spec.ts`)

## StatsService — sortByCounty Tests

- [ ] Test: sorts `Stats[]` alphabetically by `country` field (file: `stats.service.spec.ts`)
- [ ] Test: sets `countryInfo.iso2 = 'ALL'` for the row where `country === 'World'` (file: `stats.service.spec.ts`)
- [ ] Test: returns the original value (not throw) when `stats` is null/undefined/empty (file: `stats.service.spec.ts`)

## StatsService — sortByContinent Tests

- [ ] Test: sorts `ContinentStats[]` alphabetically by `continent` field (file: `stats.service.spec.ts`)
- [ ] Test: returns the original value when `stats` is falsy (file: `stats.service.spec.ts`)

## StatsService — Utility Helper Tests

- [ ] Test: `generateRandomHexColor()` returns a string parseable as a base-16 number (file: `stats.service.spec.ts`)
- [ ] Test: `convertHexToRgbOpacity('#ff8040', 50)` returns `rgba(255,128,64,0.5)` (file: `stats.service.spec.ts`)

## StatsService — Reactive Getters Tests

- [ ] Test: `continentStats$` getter emits via `statsQuery.selectResult()` (file: `stats.service.spec.ts`)
- [ ] Test: `loading$` getter emits the inverse of `selectLoaded()` (file: `stats.service.spec.ts`)
- [ ] Test: `loaded$` getter emits directly from `selectLoaded()` (file: `stats.service.spec.ts`)

## StatsQuery — TestBed Scaffolding

- [ ] Provide `StatsQuery` and `StatsStore` as real instances (not spies) in `TestBed.configureTestingModule` (file: `stats.query.spec.ts`)
- [ ] Reset store state in `beforeEach` via `store.clearStore()` to guarantee test isolation (file: `stats.query.spec.ts`)

## StatsQuery — Selector Tests

- [ ] Test: `selectResult()` emits `null` from initial state (file: `stats.query.spec.ts`)
- [ ] Test: `selectLoaded()` emits `false` from initial state (file: `stats.query.spec.ts`)
- [ ] Test: `selectError()` emits `undefined` from initial state (file: `stats.query.spec.ts`)

## StatsQuery — Mutation Tests

- [ ] Test: `setResult(mockArray)` causes `selectResult()` to emit the same array (file: `stats.query.spec.ts`)
- [ ] Test: `setLoaded(true)` causes `selectLoaded()` to emit `true` (file: `stats.query.spec.ts`)
- [ ] Test: `setError('some error')` causes `selectError()` to emit `'some error'` (file: `stats.query.spec.ts`)
- [ ] Test: `clearStore()` resets `result` to `null`, `loaded` to `false`, `error` to `undefined` (file: `stats.query.spec.ts`)

## Coverage Gate

- [ ] Run `ng test --code-coverage` and confirm coverage for `stats.service.ts` is >= 80%
- [ ] Run `ng test --code-coverage` and confirm coverage for `stats.query.ts` is >= 80%
- [ ] Confirm zero new test failures in the full suite after adding the two spec files
- [ ] Close GitHub Issue #87 once all acceptance criteria are green
