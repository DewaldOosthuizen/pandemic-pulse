# Proposal: catchError Resilience for StatsService and NewsService HTTP Methods

## Problem

`StatsService` exposes four public Observable-returning HTTP methods and none
apply a `catchError` operator in their pipe:

- `getAllCovidStatsPerCountry()` — line 33, stats.service.ts
- `getAllCovidStats()` — line 41, stats.service.ts
- `getCovidHistoricalStatsForCountry()` — line 50, stats.service.ts
- `getCovidContinentStats()` — line 68, stats.service.ts

The global `AppHttpInterceptor`
(`src/app/common/providers/http.interceptor.service.ts`) logs and re-throws
errors. It is the last line of defence for logging, NOT for recovery. Without
service-level `catchError`, any transient network failure (HTTP 5xx, status 0,
timeout) propagates as an uncaught Observable error to the subscribing
component. The subscription is torn down, the component is left in a permanent
loading state, and the user sees a blank screen with no feedback.

`NewsService.searchNews()` (`src/app/news/services/news.service.ts`, line 28)
already handles errors in its subscribe `error` callback, but uses a raw
`.subscribe()` call with no `catchError` in the pipe. This is acceptable for
fire-and-forget side-effect methods that update a store directly, but the
pattern must be explicitly documented as intentional and the error callback
must remain.

`AppHttpService` (`src/app/common/providers/app-http.service.ts`) currently
does not have a shared `handleError<T>()` helper. Adding one eliminates copy-
paste repetition across services.


## Root Cause

`stats.service.ts` imports `map` from `rxjs/operators` (line 14) but never
imports `catchError` or `EMPTY`/`of`. Each pipe terminates after `map` with no
error recovery branch. A backend HTTP error bypasses the `map` and surfaces
directly to the subscriber.


## Solution

### 1. Add `handleError<T>()` to AppHttpService

File: `src/app/common/providers/app-http.service.ts`

Add a generic helper method that returns an `OperatorFunction<T, T>` wrapping
`catchError`. This is the single place where error-fallback logic lives.

BEFORE (no such method exists — lines 1-145 show no handleError):

```typescript
// app-http.service.ts — no handleError helper
import { Injectable } from '@angular/core';
import { HttpHeaders, HttpParams, HttpClient } from '@angular/common/http';
import { Observable, ReplaySubject, catchError, of } from 'rxjs';
```

AFTER (add after existing getter methods, before closing brace, ~line 146):

```typescript
import { Injectable } from '@angular/core';
import { HttpHeaders, HttpParams, HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, ReplaySubject, catchError, of, OperatorFunction } from 'rxjs';
import { getLogger } from '../../../config/loggerConfig';  // three levels up from src/app/common/providers/

const log = getLogger('app-http.service.ts');

// ... existing class body ...

  handleError<T>(context: string, fallback: T): OperatorFunction<T, T> {
    return catchError((err: HttpErrorResponse) => {
      log.error(`${context} — HTTP ${err.status}: ${err.message}`);
      return of(fallback);
    });
  }
```

Note on the import path: `app-http.service.ts` resides at
`src/app/common/providers/`. Three `../` steps reach `src/`, then
`config/loggerConfig` resolves correctly. The path is
`'../../../config/loggerConfig'` — identical to how `stats.service.ts` at the
same depth imports it at line 12.


### 2. Add catchError to all StatsService HTTP methods

File: `src/app/stats/service/stats.service.ts`

Add `catchError` import alongside `map` (line 14) and thread `handleError()`
into every pipe.

BEFORE — `getAllCovidStatsPerCountry` (lines 33-39):

```typescript
getAllCovidStatsPerCountry(): Observable<Array<Stats>> {
  return this.http.get<{ status: number, message: string, payload: Array<Stats> }>(
    `${AppConfig.serviceBasePaths.backend}/stats/country`,
    this.appHttp.defaultGetOptions
  ).pipe(
    map(response => response.status === 200 ? this.sortByCounty(response.payload) : [])
  );
}
```

AFTER:

```typescript
getAllCovidStatsPerCountry(): Observable<Array<Stats>> {
  return this.http.get<{ status: number, message: string, payload: Array<Stats> }>(
    `${AppConfig.serviceBasePaths.backend}/stats/country`,
    this.appHttp.defaultGetOptions
  ).pipe(
    map(response => response.status === 200 ? this.sortByCounty(response.payload) : []),
    this.appHttp.handleError<Array<Stats>>('getAllCovidStatsPerCountry', [])
  );
}
```

BEFORE — `getAllCovidStats` (lines 41-47):

```typescript
getAllCovidStats(): Observable<Stats> {
  return this.http.get<{ status: number, message: string, payload: Stats }>(
    `${AppConfig.serviceBasePaths.backend}/stats/all`,
    this.appHttp.defaultGetOptions
  ).pipe(
    map(response => response.status === 200 ? response.payload : new Stats())
  );
}
```

AFTER:

```typescript
getAllCovidStats(): Observable<Stats> {
  return this.http.get<{ status: number, message: string, payload: Stats }>(
    `${AppConfig.serviceBasePaths.backend}/stats/all`,
    this.appHttp.defaultGetOptions
  ).pipe(
    map(response => response.status === 200 ? response.payload : new Stats()),
    this.appHttp.handleError<Stats>('getAllCovidStats', new Stats())
  );
}
```

BEFORE — `getCovidHistoricalStatsForCountry` (lines 50-66):

```typescript
  ).pipe(
    map(response => response.status === 200 ? response.payload : new Stats())
  );
```

AFTER:

```typescript
  ).pipe(
    map(response => response.status === 200 ? response.payload : new Stats()),
    this.appHttp.handleError<Stats>('getCovidHistoricalStatsForCountry', new Stats())
  );
```

BEFORE — `getCovidContinentStats` (lines 68-83):

```typescript
  ).pipe(
    map(response => response.status === 200 ? response.payload : [])
  );
```

AFTER:

```typescript
  ).pipe(
    map(response => response.status === 200 ? response.payload : []),
    this.appHttp.handleError<Array<ContinentStats>>('getCovidContinentStats', [])
  );
```

Import line change (line 14) — add `catchError` is NOT needed directly in
stats.service.ts since it delegates to `appHttp.handleError`. No import change
required in stats.service.ts.


### 3. NewsService — no structural change required

File: `src/app/news/services/news.service.ts`

`searchNews()` is a void method that calls `.subscribe()` directly and already
handles errors in the `error` callback (lines 55-61). This is a valid pattern
for store-update side-effect methods. No catchError pipe operator is needed.

The issue description flagged `news.page.ts` but the actual risk lives in
`news.service.ts`. Both are already guarded. No code change required here —
document as intentional.


## Acceptance Criteria

1. `AppHttpService.handleError<T>()` exists and compiles cleanly.
2. Import of `getLogger` in `app-http.service.ts` uses relative path
   `'../../../config/loggerConfig'` (three levels up from
   `src/app/common/providers/`).
3. All four Observable-returning HTTP methods in `StatsService` pipe through
   `this.appHttp.handleError(...)` after `map`.
4. Unit tests for `StatsService` cover HTTP 500 and status-0 (network error)
   for each method — all must return the typed fallback without throwing.
5. Unit tests for `AppHttpService.handleError()` verify the log call and
   returned fallback.
6. No component subscription crashes on backend unavailability.
