# Tasks: Phase 6 — CommonJS and Export Hardening

## ExportComponent Refactor

- [ ] Remove `PrettyJsonPipe` imports and manual pipe instantiation from `src/app/common/components/data-export/components/export.component.ts`.
- [ ] Replace JSON stringify/parse cloning with an explicit typed export-row extraction helper.
- [ ] Replace full-payload log output with concise structured logging that does not serialize the entire table data.
- [ ] Update `src/app/common/components/data-export/components/export.component.spec.ts` to cover the new extraction path.

## DocumentExportService Cleanup

- [ ] Introduce a typed export-record model for `DocumentExportService` instead of `any[]`.
- [ ] Replace `for...in` plus `hasOwnProperty` with `Object.keys(...)` iteration in `exportAsCSVFile()`.
- [ ] Replace `var blob` with `const blob` in `exportAsCSVFile()`.
- [ ] Replace `console.error(...)` with project logger usage in the Excel fallback path.
- [ ] Add or update specs covering Excel fallback and CSV generation behavior.

## CommonJS Strategy

- [ ] Inventory active usage sites for `country-list`, `file-saver`, and `xlsx-js-style`.
- [ ] Decide per dependency whether to replace it with an ESM-friendly alternative or explicitly contain it via `allowedCommonJsDependencies` in `angular.json`.
- [ ] Implement the chosen strategy in `angular.json` and/or dependency usage code.
- [ ] Document the decision in the proposal implementation notes so the trade-off is explicit.

## NewsSearch Typing Cleanup

- [ ] Replace `new Array()` initialization in `src/app/news/components/news-search/news-search.component.ts` with typed array literals.
- [ ] Remove `any` from the `country-list` sort callback by introducing a typed adapter or model.
- [ ] Update `news-search.component.spec.ts` if the country-loading contract changes.

## Verification

- [ ] Run `npm run lint`.
- [ ] Run `npm run build` and confirm the CommonJS warning posture matches the chosen strategy.
- [ ] Run `npm run test -- --watch=false --browsers=ChromeHeadless` and document the known Chrome-binary blocker if unchanged.
