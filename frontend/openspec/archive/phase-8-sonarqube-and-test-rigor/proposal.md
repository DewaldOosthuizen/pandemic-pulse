# Proposal: Phase 8 — SonarQube and Test Rigor

## Overview

Beyond the architectural cleanup phases, the remaining backlog includes classic static-analysis and test-quality findings: broad `NO_ERRORS_SCHEMA` use across many specs, legacy `new Array()` and other low-value code smells, direct `console.error(...)` logging in app code, and no repository-local SonarQube configuration or documented scan workflow. These gaps make maintainability debt harder to quantify and allow avoidable findings to accumulate. This phase formalizes the SonarQube posture for the repository and tightens test discipline so future regressions are visible instead of silently tolerated.

## Issues

### Issue 1 — Broad NO_ERRORS_SCHEMA usage hides template wiring problems in many specs

**File:** `src/app/settings/pages/settings.page.spec.ts`

**Problem:** The test suite still contains many specs that rely on `schemas: [NO_ERRORS_SCHEMA]` as a blanket escape hatch, including `settings.page.spec.ts`, `toggle-theme-button.component.spec.ts`, `news-card.component.spec.ts`, `stats.page.spec.ts`, and numerous others identified in the spec inventory. This suppresses real template-binding failures and reduces the value of unit tests.

**Fix:** Audit each spec that currently uses `NO_ERRORS_SCHEMA` and replace it with explicit declarations/imports wherever practical. Keep `NO_ERRORS_SCHEMA` only where there is a documented, justified reason that would be disproportionate to model in the test.

Before:
```typescript
TestBed.configureTestingModule({
  declarations: [SettingsPage],
  imports: [IonicModule.forRoot()],
  schemas: [NO_ERRORS_SCHEMA],
});
```

After:
```typescript
TestBed.configureTestingModule({
  declarations: [SettingsPage, RequiredChildComponent],
  imports: [IonicModule.forRoot(), RequiredPipeModule],
});
```
_or retain `NO_ERRORS_SCHEMA` only with an explicit justification comment._

### Issue 2 — App code still contains Sonar-style maintainability smells (`new Array`, `any`, direct console logging)

**File:** `src/app/settings/service/local-storage.service.ts`

**Problem:** The remaining code inventory still shows `new Array<StorageItem>()`, `new Array<any>()`, and other legacy constructions in `LocalStorageWorker`, `NewsSearchComponent`, and `ContinentStatsComponent`. `AppHttpInterceptor` and `DocumentExportService` still use direct `console.error(...)` logging. These are not catastrophic bugs, but they are recurring static-analysis findings that keep technical debt noisy.

**Fix:** Normalize legacy constructions to array literals and typed collections, replace remaining direct `console.error(...)` usage with project logger calls, and tighten `any` types where a concrete model is available. Track the cleanup explicitly as SonarQube-driven debt reduction rather than ad hoc edits.

Before:
```typescript
let list = new Array<StorageItem>();
private _filteredCountries: Array<{ code: string; name: string }> = new Array();
console.error(`[HTTP ${err.status}] ${err.url}`, err.message);
```

After:
```typescript
const list: StorageItem[] = [];
private _filteredCountries: CountryOption[] = [];
log.error(() => `[HTTP ${err.status}] ${err.url} ${err.message}`);
```

### Issue 3 — Repository lacks explicit SonarQube scan configuration and workflow guidance

**File:** `package.json`

**Problem:** The repository currently has no visible SonarQube scanner configuration, no `sonar-project.properties`, and no npm script for reproducible local/static analysis scans. If SonarQube findings are to be addressed systematically, the project needs an explicit scanning contract instead of relying on external CI magic.

**Fix:** Add repository-local SonarQube configuration (for example `sonar-project.properties`) that points at `src/`, test files, and coverage output, and add an npm script or documented command for running the scan. The configuration should reflect the Angular/Ionic project layout and known test environment constraints.

Before:
```text
No repository-local SonarQube configuration file or scan script exists.
```

After:
```properties
sonar.projectKey=covid19-hub-ionic
sonar.sources=src
sonar.tests=src
sonar.test.inclusions=**/*.spec.ts
sonar.javascript.lcov.reportPaths=coverage/lcov.info
```

### Issue 4 — Test rigor remains partially blocked by environment and needs a documented strategy

**File:** `package.json`

**Problem:** `npm run test -- --watch=false --browsers=ChromeHeadless` still fails in this environment because no Chrome binary is installed, which means test verification repeatedly stops at the same infrastructure blocker. Without a documented fallback strategy (for example `CHROME_BIN`, Chromium package guidance, or CI-only browser execution), future cleanup phases will keep rediscovering the same limitation.

**Fix:** Document and encode the browser-test strategy in project scripts or contributor docs. That may mean adding a note in README/openspec tasks, introducing a `test:ci` variant with explicit `CHROME_BIN`, or documenting the expected container/runner prerequisites. The goal is not to hide the blocker but to make the path deterministic.

Before:
```json
"test": "ng test --watch=false --code-coverage"
```

After:
```json
"test": "ng test --watch=false --code-coverage",
"test:ci": "CHROME_BIN=${CHROME_BIN:-google-chrome} ng test --watch=false --browsers=ChromeHeadless --code-coverage"
```
_or an equivalent documented runner strategy._
