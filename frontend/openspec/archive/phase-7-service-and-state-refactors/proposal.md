# Proposal: Phase 7 — Service and State Refactors

## Overview

The largest remaining architectural debt is concentrated in service and component responsibilities rather than deprecated APIs. `StatsService` still combines HTTP orchestration, sorting, date formatting, chart creation, and Chart.js global configuration; `CountryStatsComponent` and `GlobalStatsComponent` still manipulate canvases through direct DOM writes (`innerHTML`, `document.getElementById`) and carry broad `any`-typed view state; and several services still instantiate pipes directly in imperative logic. These are not cosmetic concerns. They make the code harder to test, inflate the blast radius of changes, and are precisely the kind of maintainability issues static analyzers such as SonarQube surface repeatedly. This phase decomposes those responsibilities so the stats feature becomes modular, typed, and easier to verify.

## Issues

### Issue 1 — StatsService remains a god service spanning transport, transformation, and rendering concerns

**File:** `src/app/stats/service/stats.service.ts`

**Problem:** `StatsService` currently owns HTTP requests (`getAllCovidStats*`), store mutation (`setStatsForContinents()`), collection sorting (`sortByCounty`, `sortByContinent`), chart rendering (`drawLineBarRadarGraph`, `drawPieGraph`), color generation, and date formatting via direct `new CustomDateTimePipe('en')` instantiation. This is a textbook mixed-responsibility service and guarantees that changes in one concern spill into unrelated tests.

**Fix:** Split the service by concern. Keep HTTP and query-store orchestration in `StatsService`, move chart-building/rendering helpers into a dedicated stats-chart helper/service, and move formatting/sorting logic into pure utilities that can be tested without Angular DI or DOM access. Eliminate direct pipe instantiation from service logic.

Before:
```typescript
export class StatsService {
  getAllCovidStatsPerCountry() { ... }
  drawLineBarRadarGraph(...) { ... }
  drawPieGraph(...) { ... }
  sortByCounty(stats: Array<Stats>) {
    a.updated = new CustomDateTimePipe('en').transform(...);
  }
}
```

After:
```typescript
export class StatsService {
  getAllCovidStatsPerCountry() { ... }
  getAllCovidStats() { ... }
  getCovidContinentStats() { ... }
}

export class StatsChartService {
  drawLineBarRadarGraph(...) { ... }
  drawPieGraph(...) { ... }
}

export function sortCountryStats(stats: Stats[]): Stats[] { ... }
```

### Issue 2 — CountryStatsComponent still uses direct DOM mutation and broad `any` state

**File:** `src/app/stats/components/country-stats/country-stats.component.ts`

**Problem:** The component still rebuilds chart canvases via `parent.innerHTML = '<canvas ...>'` and resolves nodes with `document.getElementById(...)`. It also keeps `historicalData: any` and `countryHistoryDataSource: MatTableDataSource<any>`, which weakens type safety around historical stats rendering. Direct DOM writes bypass Angular’s templating model and are brittle to test.

**Fix:** Replace imperative canvas DOM reconstruction with template-owned canvas elements and `@ViewChild` references or a dedicated chart host component. Introduce a typed historical-stats model instead of `any`, and push chart assembly into a dedicated helper/service rather than the component body.

Before:
```typescript
parent.innerHTML = `<canvas id="historicalStats_${iso2}" ...></canvas>`;
this.historicalStatsCanvas = document.getElementById(...) as HTMLCanvasElement | null;
private historicalData: any = { country: null };
```

After:
```typescript
@ViewChild('historicalStatsCanvas') historicalStatsCanvas?: ElementRef<HTMLCanvasElement>;
private historicalData: HistoricalStats | null = null;
this.statsChartPresenter.renderHistoricalChart(...);
```

### Issue 3 — GlobalStatsComponent still mutates DOM through `innerHTML` and manual element removal

**File:** `src/app/stats/components/global-stats/global-stats.component.ts`

**Problem:** `toggleGlobalStatsView()` still removes child nodes manually and recreates the chart canvas with `parent.innerHTML = '<canvas ...>'`. This pattern mirrors the earlier unsafe-template concerns: it is not a security issue in this exact case because the HTML is static, but it is still a poor Angular practice and an unnecessary imperative escape hatch.

**Fix:** Move canvas ownership into the template and manage chart lifecycle through `ViewChild` references and chart recreation methods, not raw DOM string injection. Keep the chart-type toggle but make it operate on component state instead of DOM markup.

Before:
```typescript
if (child != null) {
  parent.removeChild(child);
}
parent.innerHTML = '<canvas id="globalStats" ...></canvas>';
```

After:
```typescript
@ViewChild('globalStatsCanvas') globalStatsCanvas?: ElementRef<HTMLCanvasElement>;
this.globalStatsChartType = value;
this.renderGlobalChart();
```

### Issue 4 — Service-side pipe instantiation persists in multiple features

**File:** `src/app/activity-generator/services/activity-generator.service.ts`

**Problem:** `ActivityGeneratorService` and `VaccineService` still instantiate `new PrettyJsonPipe()` directly when building error messages, and `StatsService.sortByCounty()` still instantiates `new CustomDateTimePipe('en')`. Pipes are view-layer constructs; constructing them manually inside services is a layering violation and complicates testing.

**Fix:** Replace service-side pipe instantiation with pure helper functions, explicit serializers, or logger-safe formatting utilities. Services should depend on plain functions or injected collaborators, never ad hoc pipe construction.

Before:
```typescript
throw Error('Failed to generate activity: ' + new PrettyJsonPipe().transform(result));
this.vaccineQuery.setError('Failed to get vaccine details: ' + new PrettyJsonPipe().transform(result));
a.updated = new CustomDateTimePipe('en').transform(...);
```

After:
```typescript
throw Error(`Failed to generate activity: ${serializeApiResponse(result)}`);
this.vaccineQuery.setError(buildVaccineErrorMessage(result));
return sortCountryStatsWithFormatter(stats, formatUpdatedTimestamp);
```
