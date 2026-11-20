# Issue #88 — Fix `@types/chart.js` v2 / `chart.js` v4 Type Mismatch

## Problem

`package.json` carries a dual conflict:
- Runtime dep: `chart.js: ^4.4.3`  (v4, ships its own bundled `.d.ts`)
- Dev dep: `@types/chart.js: ^2.9.41`  (v2 DefinitelyTyped package, archived)

The v2 `@types` package models a completely different API. It does not declare
`registerables`, v4 plugin architecture, or v4 scale/options shapes. TypeScript
may resolve these declarations before the bundled ones, making the compiler
see incorrect interfaces and forcing `any` casts throughout chart-related code.
The `@types/chart.js` README explicitly states it must not be used with Chart.js >= 3.

## Root Cause

`@types/chart.js` should never have been added alongside `chart.js` v4. Chart.js v4
bundles its own TypeScript declarations at `node_modules/chart.js/types/index.d.ts`.
No separate `@types` package is required or correct.

## Solution

### 1. package.json

Remove the orphaned dev dependency.

Before (package.json, devDependencies section):
```json
"@types/chart.js": "^2.9.41",
```

After:
```
(line deleted entirely)
```

No replacement is needed. chart.js v4 provides its own declarations.

### 2. stats.service.ts — retype drawLineBarRadarGraph and drawPieGraph

File: `src/app/stats/service/stats.service.ts`

Import `ChartType`, `ChartDataset`, `Chart` already present. Add `ChartConfiguration`.

Before (line 11):
```typescript
import { Chart, registerables } from 'chart.js';
```

After:
```typescript
import { Chart, registerables, ChartType, ChartDataset } from 'chart.js';
```

Before (line 117):
```typescript
drawLineBarRadarGraph(view: any, chart: any, canvas: any, ctx: any, headings: any, data: any, label: any): any {
```

After:
```typescript
drawLineBarRadarGraph(
  view: ChartType,
  chart: Chart | null,
  canvas: HTMLCanvasElement | null,
  ctx: CanvasRenderingContext2D | null,
  headings: string[],
  data: ChartDataset[],
  label: string
): Chart | null {
```

Before (line 154):
```typescript
drawPieGraph(view: any, chart: any, canvas: any, ctx: any, headings: any, data: any, colors: any, label: any): any {
```

After:
```typescript
drawPieGraph(
  view: ChartType,
  chart: Chart | null,
  canvas: HTMLCanvasElement | null,
  ctx: CanvasRenderingContext2D | null,
  headings: string[],
  data: number[],
  colors: string[],
  label: string
): Chart | null {
```

### 3. continent-graphs.component.ts — retype chart fields and toggle parameter

File: `src/app/stats/components/continent-graphs/continent-graphs.component.ts`

Before (line 21–24):
```typescript
public continentStatsChartType: string = 'bar';
private _continentStatsChart: any;
private _continentStatsCanvas: any;
private _continentStatsCanvasCtx: any;
```

After:
```typescript
public continentStatsChartType: ChartType = 'bar';
private _continentStatsChart: Chart | null = null;
private _continentStatsCanvas: HTMLCanvasElement | null = null;
private _continentStatsCanvasCtx: CanvasRenderingContext2D | null = null;
```

Add Chart and ChartType to the import at line 1 (there is no existing chart.js import):
```typescript
import { Chart, ChartType, ChartDataset } from 'chart.js';
```

Before (line 86):
```typescript
toggleContinentStatsView(value: string): void {
```

After:
```typescript
toggleContinentStatsView(value: ChartType): void {
```

Before (line 70 — createCanvas parameter):
```typescript
createCanvas(value: string): void {
```

After:
```typescript
createCanvas(value: ChartType): void {
```

The dataset array at line 110 should be typed:
```typescript
const data: ChartDataset[] = [
```

### 4. country-stats.component.ts — retype chart fields, remove readonly, fix toggle signature

File: `src/app/stats/components/country-stats/country-stats.component.ts`

#### 4a. Add chart.js import

Before (line 1, existing imports — no chart.js import present):
```typescript
import { CustomDatePipe2 } from 'src/app/common/pipes/customDate2.pipe.';
```

After (add new import line after the existing imports):
```typescript
import { CustomDatePipe2 } from 'src/app/common/pipes/customDate2.pipe.';
import { Chart, ChartType, ChartDataset } from 'chart.js';
```

#### 4b. Retype the four chart fields (lines 34, 41–43)

Before:
```typescript
public historicalStatsChartType: string = 'line';
...
private readonly historicalStatsChart: any;
private historicalStatsCanvas: any;
private historicalStatsCanvasCtx: any;
```

After:
```typescript
public historicalStatsChartType: ChartType = 'line';
...
private historicalStatsChart: Chart | null = null;
private historicalStatsCanvas: HTMLCanvasElement | null = null;
private historicalStatsCanvasCtx: CanvasRenderingContext2D | null = null;
```

Key decisions:
- `readonly` is removed from `historicalStatsChart` (line 41). The field is `readonly`
  in the existing code but is never assigned after construction — the `drawLineBarRadarGraph`
  call at lines 222–230 discards the returned `Chart | null`. Keeping `readonly` would
  prevent the correct fix of capturing the return value. Remove `readonly` and assign the
  return value so the chart instance can be destroyed/recreated on subsequent renders,
  matching the pattern already used in `ContinentGraphsComponent._continentStatsChart`.
- `historicalStatsCanvas` and `historicalStatsCanvasCtx` have no `readonly` modifier and
  are reassigned inside `toggleHistoricalStatsView`, so no change to their mutability is needed.

#### 4c. Fix toggleHistoricalStatsView parameter (line 146)

Before:
```typescript
public toggleHistoricalStatsView(chartType: string): void {
```

After:
```typescript
public toggleHistoricalStatsView(chartType: ChartType): void {
```

This is required because line 156 assigns `chartType` to `this.historicalStatsChartType`
which will now be typed as `ChartType`. A `string` argument cannot be assigned to `ChartType`.

Note: `toggleHistoricalStatsView` is called internally from `handleHistoricalDataSuccess`
(line 115) passing `this.historicalStatsChartType` (already `ChartType`) and from the
template via user interaction. The template binding must pass a valid `ChartType` literal
(e.g. `'line'`, `'bar'`, `'radar'`). Verify the template and chart-select-type files.

#### 4d. Capture return value in drawLineBarRadarGraph (lines 222–230)

Before:
```typescript
this.statsService.drawLineBarRadarGraph(
  this.historicalStatsChartType,
  this.historicalStatsChart,
  this.historicalStatsCanvas,
  this.historicalStatsCanvasCtx,
  headings,
  data,
  title
);
```

After:
```typescript
this.historicalStatsChart = this.statsService.drawLineBarRadarGraph(
  this.historicalStatsChartType,
  this.historicalStatsChart,
  this.historicalStatsCanvas,
  this.historicalStatsCanvasCtx,
  headings,
  data,
  title
);
```

#### 4e. Type the dataset array (line 214)

Before:
```typescript
const data = [
```

After:
```typescript
const data: ChartDataset[] = [
```

## Verification Steps

1. `npm uninstall @types/chart.js` (or remove from package.json and run `npm install`)
2. `ng build --configuration=production` — must succeed with zero errors
3. `ng test` — must pass
4. Grep for `any` in chart-related files and confirm no `any` casts remain on chart fields
