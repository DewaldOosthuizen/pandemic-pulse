# Add Unit Tests for StatsService and StatsQuery

## Overview

`StatsService` is the highest-connectivity service in the codebase (28 knowledge-graph edges)
and has zero test coverage. It is the orchestration hub for all COVID-19 statistics: HTTP
fetching, response-status branching, continent aggregation via the ELF store, and Chart.js
rendering helpers. Any regression in sorting logic, response mapping, or store interaction will
go completely undetected. `StatsQuery` — the thin ELF store adapter consumed by the service —
is equally untested. This changeset creates `stats.service.spec.ts` and `stats.query.spec.ts`
to establish a safety net before any further refactoring or dependency upgrades are attempted.

## Issues

### Issue 1 — No spec file for StatsService

**File:** `src/app/stats/service/stats.service.ts` (no spec file exists)

**Problem:**
The service exposes four public HTTP-backed methods, each containing a `response.status === 200`
ternary that silently swallows non-200 responses. The constructor eagerly calls
`setStatsForContinents()`, which interacts with the ELF store. None of this is tested.
The `sortByCounty` helper also mutates `Stats.updated` and special-cases `country === 'World'`
— two branches that are entirely invisible to the test suite.

**Fix:**

Before (no file):
```
src/app/stats/service/
  stats.service.ts         <-- source
  (no spec)
```

After:
```
src/app/stats/service/
  stats.service.ts
  stats.service.spec.ts    <-- new
```

Skeleton spec to be implemented:
```typescript
// src/app/stats/service/stats.service.spec.ts
import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { StatsService } from './stats.service';
import { AppHttpService } from '../../common/providers/app-http.service';
import { StatsQuery } from '../query/stats.query';
import { StatsStore } from '../store/stats.store';
import { Stats } from '../interface/statsPayload';
import { AppConfig } from '../../../environments/environment';

describe('StatsService', () => {
  let service: StatsService;
  let httpMock: HttpTestingController;
  let statsQuerySpy: jasmine.SpyObj<StatsQuery>;

  beforeEach(() => {
    statsQuerySpy = jasmine.createSpyObj('StatsQuery', [
      'setLoaded', 'setResult', 'setError',
      'selectResult', 'selectLoaded'
    ]);
    statsQuerySpy.selectResult.and.returnValue(of([]));
    statsQuerySpy.selectLoaded.and.returnValue(of(false));

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        StatsService,
        AppHttpService,
        { provide: StatsQuery, useValue: statsQuerySpy },
        StatsStore
      ]
    });

    service = TestBed.inject(StatsService);
    httpMock = TestBed.inject(HttpTestingController);
    // flush the constructor-triggered setStatsForContinents() call
    const initReq = httpMock.expectOne(r => r.url.includes('/stats/continents'));
    initReq.flush({ status: 200, message: 'ok', payload: [] });
  });

  afterEach(() => httpMock.verify());

  // --- getAllCovidStatsPerCountry ---
  it('getAllCovidStatsPerCountry: returns sorted array on status 200', ...);
  it('getAllCovidStatsPerCountry: returns [] when status != 200', ...);
  it('getAllCovidStatsPerCountry: propagates HTTP error through observable', ...);

  // --- getAllCovidStats ---
  it('getAllCovidStats: returns payload on status 200', ...);
  it('getAllCovidStats: returns new Stats() when status != 200', ...);

  // --- getCovidHistoricalStatsForCountry ---
  it('getCovidHistoricalStatsForCountry: passes country and days as query params', ...);
  it('getCovidHistoricalStatsForCountry: returns new Stats() on non-200', ...);
  it('getCovidHistoricalStatsForCountry: uses "all" when days is falsy', ...);

  // --- getCovidContinentStats ---
  it('getCovidContinentStats: returns sorted continent array on 200', ...);
  it('getCovidContinentStats: returns [] on non-200', ...);

  // --- setStatsForContinents ---
  it('setStatsForContinents: calls setLoaded(false) then setResult then setLoaded(true)', ...);
  it('setStatsForContinents: calls setError and setLoaded(true) on HTTP error', ...);

  // --- sortByCounty ---
  it('sortByCounty: sorts alphabetically and sets iso2=ALL for World row', ...);
  it('sortByCounty: returns original value when stats is falsy', ...);

  // --- sortByContinent ---
  it('sortByContinent: sorts continents alphabetically', ...);
  it('sortByContinent: returns original value when stats is falsy', ...);

  // --- helpers ---
  it('generateRandomHexColor: returns a 6-char hex string', ...);
  it('convertHexToRgbOpacity: converts hex to rgba with correct opacity', ...);
});
```

### Issue 2 — No spec file for StatsQuery

**File:** `src/app/stats/query/stats.query.ts` (no spec file exists)

**Problem:**
`StatsQuery` wraps the ELF `StatsStore` and exposes reactive selectors (`selectResult`,
`selectLoaded`, `selectError`) as well as mutation helpers (`setResult`, `setLoaded`, `setError`,
`clearStore`). These are consumed directly by `StatsService`. With no tests, a broken selector
or a wrong initial-state assumption in the store can corrupt the entire continental stats flow
without any red test.

**Fix:**

Before (no file):
```
src/app/stats/query/
  stats.query.ts           <-- source
  (no spec)
```

After:
```
src/app/stats/query/
  stats.query.ts
  stats.query.spec.ts      <-- new
```

Skeleton spec:
```typescript
// src/app/stats/query/stats.query.spec.ts
import { TestBed } from '@angular/core/testing';
import { StatsQuery } from './stats.query';
import { StatsStore } from '../store/stats.store';
import { firstValueFrom } from 'rxjs';

describe('StatsQuery', () => {
  let query: StatsQuery;
  let store: StatsStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [StatsQuery, StatsStore]
    });
    query = TestBed.inject(StatsQuery);
    store = TestBed.inject(StatsStore);
  });

  it('selectResult: emits null from initial state', ...);
  it('selectLoaded: emits false from initial state', ...);
  it('selectError: emits undefined from initial state', ...);

  it('setResult: updates result observable', ...);
  it('setLoaded: updates loaded observable', ...);
  it('setError: updates error observable', ...);

  it('clearStore: resets all state to initial values', ...);
});
```

### Issue 3 — Constructor side-effect makes TestBed setup fragile without explicit flush

**File:** `src/app/stats/service/stats.service.ts` (lines 25-28)

**Problem:**
The constructor calls `this.setStatsForContinents()` immediately, which fires an HTTP request
before the test has set up any expectations. Without flushing this request in `beforeEach`,
`httpMock.verify()` will fail on every test, masking the real failures.

**Fix:**

Before — every test that forgets the flush gets a spurious `afterEach` failure:
```typescript
// no flush in beforeEach → httpMock.verify() throws:
// "Expected no open requests, found 1: GET /stats/continents"
```

After — `beforeEach` must always include the constructor-flush pattern:
```typescript
beforeEach(() => {
  // ... TestBed setup ...
  service = TestBed.inject(StatsService);
  httpMock = TestBed.inject(HttpTestingController);
  // flush constructor-triggered request
  const initReq = httpMock.expectOne(r => r.url.includes('/stats/continents'));
  initReq.flush({ status: 200, message: 'ok', payload: [] });
});
```

This is documented in the spec skeleton under Issue 1 and must be the standard pattern
for any future test that instantiates `StatsService`.
