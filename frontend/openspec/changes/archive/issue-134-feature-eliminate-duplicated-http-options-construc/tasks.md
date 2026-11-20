# Tasks: Issue #134

## AppHttpService — add getOptionsWithParams helper

- [ ] Add `getOptionsWithParams(extra: { [key: string]: string })` method to `AppHttpService` in `src/app/common/providers/app-http.service.ts`, returning a fresh copy of `defaultGetOptions` with extra params merged on top.

## StatsService — replace inline options with helper

- [ ] Rewrite `getCovidHistoricalStatsForCountry` in `src/app/stats/service/stats.service.ts` (lines 82–91) to call `this.appHttp.getOptionsWithParams({ country, days: days ? days.toString() : 'all' })` instead of building an inline options object.
- [ ] Remove the now-unused `HttpHeaders` and `HttpParams` imports from the top of `stats.service.ts` if no other code in the file uses them after the rewrite.
- [ ] Rewrite `getCovidContinentStats` in `src/app/stats/service/stats.service.ts` (lines 111–117) to call `this.appHttp.getOptionsWithParams({})` instead of building an inline options object.

## AppHttpService spec — cover getOptionsWithParams

- [ ] Add unit tests to `src/app/common/providers/app-http.service.spec.ts` covering:
  - `getOptionsWithParams` includes the base `ts` param alongside extra params
  - empty extra object still yields `ts` in params
  - multiple extra keys are all present
  - returned object retains base headers and `withCredentials`

## StatsService spec — verify existing tests still pass

- [ ] Run the existing `StatsService` suite (`npm test -- --include='**/stats.service.spec.ts'`) and confirm all 16 tests pass, including the param-checking cases for `getCovidHistoricalStatsForCountry` and `getCovidContinentStats`.

## Verification

- [ ] All existing and new tests pass locally (npm test / ng test)
- [ ] All existing and new lint checks pass locally (npm run lint / ng lint)
