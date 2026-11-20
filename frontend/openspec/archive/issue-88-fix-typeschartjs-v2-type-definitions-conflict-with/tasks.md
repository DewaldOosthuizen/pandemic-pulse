# Tasks — Issue #88: Fix @types/chart.js v2 conflict with chart.js v4

## Dependency

- [ ] Remove `@types/chart.js` from `package.json` devDependencies (delete the line `"@types/chart.js": "^2.9.41"`)
- [ ] Run `npm install` to update `package-lock.json`
- [ ] Verify `node_modules/chart.js/types/index.d.ts` resolves correctly: `node -e "require('chart.js'); console.log('ok')"`

## stats.service.ts

File: `src/app/stats/service/stats.service.ts`

- [ ] Add `ChartType` and `ChartDataset` to the `chart.js` import (line 11)
- [ ] Retype `drawLineBarRadarGraph` signature: replace all `any` params with `ChartType`, `Chart | null`, `HTMLCanvasElement | null`, `CanvasRenderingContext2D | null`, `string[]`, `ChartDataset[]`, `string`; return type `Chart | null`
- [ ] Retype `drawPieGraph` signature: replace all `any` params with `ChartType`, `Chart | null`, `HTMLCanvasElement | null`, `CanvasRenderingContext2D | null`, `string[]`, `number[]`, `string[]`, `string`; return type `Chart | null`

## continent-graphs.component.ts

File: `src/app/stats/components/continent-graphs/continent-graphs.component.ts`

- [ ] Add `import { Chart, ChartType, ChartDataset } from 'chart.js';` (new import, no existing chart.js import in this file)
- [ ] Retype `continentStatsChartType` from `string` to `ChartType` (line 21)
- [ ] Retype `_continentStatsChart` from `any` to `Chart | null` (line 22); initialise to `null`
- [ ] Retype `_continentStatsCanvas` from `any` to `HTMLCanvasElement | null` (line 23); initialise to `null`
- [ ] Retype `_continentStatsCanvasCtx` from `any` to `CanvasRenderingContext2D | null` (line 24); initialise to `null`
- [ ] Change `createCanvas(value: string)` parameter to `ChartType` (line 70)
- [ ] Change `toggleContinentStatsView(value: string)` parameter to `ChartType` (line 86)
- [ ] Type the dataset array in `drawLineBarRadarGraph` as `ChartDataset[]` (line 110)

## country-stats.component.ts

File: `src/app/stats/components/country-stats/country-stats.component.ts`

- [ ] Add `import { Chart, ChartType, ChartDataset } from 'chart.js';` (new import after existing imports, line ~13)
- [ ] Retype `historicalStatsChartType` from `string` to `ChartType` (line 34)
- [ ] Remove the `readonly` modifier from `historicalStatsChart` (line 41) — it must be reassignable
- [ ] Retype `historicalStatsChart` from `any` to `Chart | null` (line 41); initialise to `null`
- [ ] Retype `historicalStatsCanvas` from `any` to `HTMLCanvasElement | null` (line 42); initialise to `null`
- [ ] Retype `historicalStatsCanvasCtx` from `any` to `CanvasRenderingContext2D | null` (line 43); initialise to `null`
- [ ] Change `toggleHistoricalStatsView(chartType: string)` parameter to `ChartType` (line 146) — prevents `string → ChartType` assignment error at line 156
- [ ] Capture return value of `statsService.drawLineBarRadarGraph` into `this.historicalStatsChart` (lines 222–230)
- [ ] Type the dataset array in `drawLineBarRadarGraph` as `ChartDataset[]` (line 214)

## Template Verification

- [ ] Review `country-stats.component.html` — any `(click)` or event binding calling `toggleHistoricalStatsView` must pass a valid `ChartType` literal (`'line'`, `'bar'`, `'radar'`), not a free `string` variable
- [ ] Review `src/app/stats/components/graphs-types/chart-select-type-1.ts` and `chart-select-type-2.ts` — confirm chart type values are valid `ChartType` literals

## Build & Test Validation

- [ ] `ng build --configuration=production` passes with zero TypeScript errors
- [ ] `ng test` passes with no regressions
- [ ] Grep `any` in `stats.service.ts`, `continent-graphs.component.ts`, `country-stats.component.ts` — no `any` casts remain on chart-related fields or method signatures
- [ ] Run `tsc --noEmit` and confirm zero errors related to chart types
