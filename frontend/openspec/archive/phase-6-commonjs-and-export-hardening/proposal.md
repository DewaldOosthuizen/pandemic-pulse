# Proposal: Phase 6 — CommonJS and Export Hardening

## Overview

The remaining export pipeline still carries several code smells and build-quality issues that align with the backlog from the audit and are likely to be flagged by static analysis tools such as SonarQube: `ExportComponent` deep-clones table data by serializing through `new PrettyJsonPipe().transform(...)` and `JSON.parse(...)`, `DocumentExportService` uses broad `any[]` inputs, `hasOwnProperty`, and `var`, and the build still depends on CommonJS packages (`file-saver`, `xlsx-js-style`, and `country-list`) with no explicit containment strategy. This phase hardens the export path so it is type-safe, easier to reason about, and explicit about remaining CommonJS trade-offs instead of hiding them in ad hoc code.

## Implementation Notes

- `ExportComponent` now converts `MatTableDataSource` rows into typed `ExportRecord` objects via explicit sanitization helpers instead of instantiating `PrettyJsonPipe` and round-tripping through JSON serialization.
- `DocumentExportService` now uses a shared export-record interface, `Object.keys(...)` iteration, `const` bindings, and project logger error reporting while preserving the Excel-to-CSV fallback behavior.
- `country-list` remains in place, but its usage is isolated behind a typed `CountryOption` adapter in `NewsSearchComponent` so the component no longer owns loose `any` callbacks or `new Array()` construction.
- `file-saver`, `xlsx-js-style`, and `country-list` remain runtime dependencies for now. They are explicitly contained in `angular.json > projects.app.architect.build.options.allowedCommonJsDependencies` so the build posture is intentional and reviewable rather than implicit.

## Issues

### Issue 1 — ExportComponent uses pipe-instantiation and JSON stringify/parse as a cloning mechanism

**File:** `src/app/common/components/data-export/components/export.component.ts`

**Problem:** `export()` currently clones data via `JSON.parse(new PrettyJsonPipe().transform(...))` and logs through another direct `new PrettyJsonPipe().transform(this.data)`. This is a brittle anti-pattern: it manually instantiates a pipe inside component logic, loses type information, and couples export behavior to JSON string formatting instead of explicit data transformation.

**Fix:** Remove `PrettyJsonPipe` from the component implementation. Introduce a dedicated typed clone/sanitize helper inside the component or in a shared utility that converts `MatTableDataSource` rows into plain export records without going through string serialization. Logging should use the project logger with concise structured messages rather than serializing the full payload through a pipe.

Before:
```typescript
this.data = JSON.parse(
  new PrettyJsonPipe().transform(this.source.filteredData),
);
log.info(() => new PrettyJsonPipe().transform(this.data));
```

After:
```typescript
this.data = this.extractExportRows(this.source);
log.info(() => `Prepared ${this.data.length} export rows for ${this.fileName}`);
```

### Issue 2 — DocumentExportService still contains Sonar-style code smells (`any`, `hasOwnProperty`, `var`, broad console.error)

**File:** `src/app/common/components/data-export/services/document-export.service.ts`

**Problem:** The service still accepts `json: any[]`, emits `console.error(...)` directly in the Excel fallback path, uses `val.hasOwnProperty(key)` inside a `for...in` loop, and still declares `var blob = ...` in `exportAsCSVFile()`. Those are textbook maintainability findings for SonarQube and directly match the original audit backlog.

**Fix:** Introduce a typed export-record abstraction such as `Record<string, string | number | boolean | null>`, replace `for...in` / `hasOwnProperty` with `Object.keys(...)` iteration, replace `var` with `const`, and route error logging through the project logger. Keep the Excel-to-CSV fallback behavior, but make it explicit and typed.

Before:
```typescript
for (const key in val) {
  if (val.hasOwnProperty(key)) {
    string_result += val[key] + CSV_SEPARATOR;
  }
}
var blob = new Blob(data, { type: CSV_TYPE });
console.error('Error creating Excel file:', error);
```

After:
```typescript
for (const key of Object.keys(record)) {
  stringResult += `${record[key] ?? ''}${CSV_SEPARATOR}`;
}
const blob = new Blob(data, { type: CSV_TYPE });
log.error(() => `Failed to create Excel export: ${errorMessage}`);
```

### Issue 3 — CommonJS dependencies used by the app need an explicit strategy, not silent tolerance

**File:** `package.json`

**Problem:** The active dependency graph still includes `country-list`, `file-saver`, and `xlsx-js-style`, all of which were previously identified as CommonJS optimization-bailout sources. Today the project has neither an explicit migration plan away from them nor an explicit Angular containment policy in `angular.json`, which means the build debt is undocumented and easily rediscovered.

**Fix:** Audit each dependency usage site and choose one of two paths per package: (a) replace it with an ESM-compatible alternative; or (b) document and explicitly allow it in `angular.json` under `allowedCommonJsDependencies` until replacement is feasible. The spec should not allow the current implicit state to persist.

Before:
```json
"dependencies": {
  "country-list": "^2.3.0",
  "file-saver": "^2.0.5",
  "xlsx-js-style": "^1.2.0"
}
```

After:
```json
"build": {
  "options": {
    "allowedCommonJsDependencies": [
      "country-list",
      "file-saver",
      "xlsx-js-style"
    ]
  }
}
```
_or those packages are replaced and the allow-list is unnecessary._

### Issue 4 — country-list usage in NewsSearchComponent still uses legacy array construction and loose typing

**File:** `src/app/news/components/news-search/news-search.component.ts`

**Problem:** `_filteredCountries` is initialized with `new Array()`, and `loadCountries()` sorts `getData()` with `(a: any, b: any)`. This is both weak typing and needless old-style construction. It is the kind of low-value but high-noise issue SonarQube will keep surfacing until the code is normalized.

**Fix:** Replace `new Array()` with `[]`, introduce a typed country model for the `country-list` return shape, and remove `any` from the sort callback. If `country-list` remains CommonJS, isolate its usage behind a small typed adapter so the component does not own both typing and package quirks.

Before:
```typescript
private _filteredCountries: Array<{ code: string; name: string }> = new Array();
this._countryList = getData().sort((a: any, b: any) => {
```

After:
```typescript
private _filteredCountries: Array<CountryOption> = [];
this._countryList = getCountryOptions().sort((a, b) => a.name.localeCompare(b.name));
```
