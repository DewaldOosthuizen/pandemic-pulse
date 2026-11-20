# Tasks: Issue 96 — catchError Resilience for StatsService HTTP Methods

## Category: AppHttpService — Shared Error Helper

- [ ] Add `HttpErrorResponse` to the `@angular/common/http` import in
      `src/app/common/providers/app-http.service.ts`
- [ ] Add `OperatorFunction` to the `rxjs` import in
      `src/app/common/providers/app-http.service.ts`
- [ ] Add `import { getLogger } from '../../../config/loggerConfig';` to
      `src/app/common/providers/app-http.service.ts`
      (path: three `../` from `src/app/common/providers/` → `src/config/loggerConfig`)
- [ ] Add `const log = getLogger('app-http.service.ts');` module-level constant
- [ ] Implement `handleError<T>(context: string, fallback: T): OperatorFunction<T, T>`
      method on `AppHttpService` using `catchError` + `of(fallback)` + `log.error`


## Category: StatsService — Wire catchError into HTTP pipes

- [ ] In `getAllCovidStatsPerCountry()` (line ~38): append
      `this.appHttp.handleError<Array<Stats>>('getAllCovidStatsPerCountry', [])`
      as the last operator in the `pipe()`
- [ ] In `getAllCovidStats()` (line ~46): append
      `this.appHttp.handleError<Stats>('getAllCovidStats', new Stats())`
      as the last operator in the `pipe()`
- [ ] In `getCovidHistoricalStatsForCountry()` (line ~64): append
      `this.appHttp.handleError<Stats>('getCovidHistoricalStatsForCountry', new Stats())`
      as the last operator in the `pipe()`
- [ ] In `getCovidContinentStats()` (line ~81): append
      `this.appHttp.handleError<Array<ContinentStats>>('getCovidContinentStats', [])`
      as the last operator in the `pipe()`
- [ ] Verify no direct `catchError` import is needed in `stats.service.ts`
      (delegated entirely to `appHttp.handleError`)


## Category: NewsService — Document Intentional Pattern

- [ ] Add inline comment above `searchNews()` subscribe block in
      `src/app/news/services/news.service.ts` documenting that the `error`
      callback in the subscribe is intentional for this void/store-update method


## Category: Unit Tests — AppHttpService

File: `src/app/common/providers/app-http.service.spec.ts`

- [ ] Add test: `handleError returns fallback value on HttpErrorResponse (HTTP 500)`
- [ ] Add test: `handleError returns fallback value on network error (status 0)`
- [ ] Add test: `handleError calls log.error with context string`


## Category: Unit Tests — StatsService

File: `src/app/stats/service/stats.service.spec.ts`

- [ ] Add test: `getAllCovidStatsPerCountry returns [] on HTTP 500`
- [ ] Add test: `getAllCovidStatsPerCountry returns [] on network error (status 0)`
- [ ] Add test: `getAllCovidStats returns new Stats() on HTTP 500`
- [ ] Add test: `getAllCovidStats returns new Stats() on network error (status 0)`
- [ ] Add test: `getCovidHistoricalStatsForCountry returns new Stats() on HTTP 500`
- [ ] Add test: `getCovidHistoricalStatsForCountry returns new Stats() on network error (status 0)`
- [ ] Add test: `getCovidContinentStats returns [] on HTTP 500`
- [ ] Add test: `getCovidContinentStats returns [] on network error (status 0)`


## Category: Verification

- [ ] `ng build` completes with no TypeScript errors
- [ ] All new and existing unit tests pass (`ng test --watch=false`)
- [ ] Manual smoke test: block the backend URL in DevTools Network and confirm
      the stats page renders an empty list instead of crashing or staying in
      indefinite loading state
