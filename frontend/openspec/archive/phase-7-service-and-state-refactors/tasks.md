# Tasks: Phase 7 — Service and State Refactors

## StatsService Decomposition

- [ ] Identify the chart-related methods in `src/app/stats/service/stats.service.ts` and extract them into a dedicated chart helper/service.
- [ ] Extract sorting/formatting logic from `StatsService` into pure utilities with focused unit tests.
- [ ] Remove direct `new CustomDateTimePipe(...)` instantiation from service logic.
- [ ] Update `stats.service.spec.ts` to test the slimmer orchestration-focused service contract.

## CountryStatsComponent Modernization

- [ ] Replace direct `document.getElementById(...)` lookups in `country-stats.component.ts` with template-owned element references.
- [ ] Remove `parent.innerHTML = ...` canvas reconstruction from `country-stats.component.ts`.
- [ ] Replace `historicalData: any` and `MatTableDataSource<any>` with typed historical-stats models.
- [ ] Update `country-stats.component.spec.ts` for the new chart-hosting approach.

## GlobalStatsComponent Modernization

- [ ] Replace DOM child removal and `innerHTML` canvas recreation in `global-stats.component.ts` with template-owned canvas references.
- [ ] Keep chart lifecycle explicit through a render helper rather than raw DOM mutation.
- [ ] Update `global-stats.component.spec.ts` to assert behavior through component state rather than document mutation.

## Service Layering Cleanup

- [ ] Remove manual `PrettyJsonPipe` instantiation from `activity-generator.service.ts`.
- [ ] Remove manual `PrettyJsonPipe` instantiation from `vaccine.service.ts`.
- [ ] Introduce pure serializer/formatter helpers for error messages used by services.
- [ ] Add or update tests covering the new formatter/helper behavior.

## Verification

- [ ] Run `npm run lint`.
- [ ] Run `npm run build`.
- [ ] Run `npm run test -- --watch=false --browsers=ChromeHeadless` and document the known Chrome-binary blocker if unchanged.
