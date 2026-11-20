# Tasks: Issue #108

## StatsService — Chart Method Specs

- [ ] In `src/app/stats/service/stats.service.spec.ts`, add a `describe('chart methods', ...)` block after the existing `sortByContinent` tests
- [ ] Add test: `drawLineBarRadarGraph` with a non-null `chart` argument — verify `chart.clear()` and `chart.destroy()` are called before constructing a new Chart instance
- [ ] Add test: `drawLineBarRadarGraph` with null `ctx` and null `canvas` — verify return value is `null` (no Chart constructed)
- [ ] Add test: `drawPieGraph` with a non-null `chart` argument — verify `chart.clear()` and `chart.destroy()` are called
- [ ] Add test: `drawPieGraph` with null `ctx` or null `canvas` — verify return value is `null`
- [ ] Stub the `Chart` constructor for chart-method tests (e.g. spy on `window.Chart` or mock `chart.js` module) so no real canvas DOM is required

## CountryStatsComponent — New Spec File

- [ ] Create `src/app/stats/components/country-stats/country-stats.component.spec.ts`
- [ ] Configure `TestBed` with `CountryStatsComponent`, declare any required child components or use `NO_ERRORS_SCHEMA`, and provide a `StatsService` spy
- [ ] Add test: component constructs without error (smoke test via `expect(component).toBeTruthy()`)
- [ ] Add test: `@Input() stats` assigned a mock `Stats` object — verify `component.stats` equals the mock
- [ ] Add test: `@Input() continentStats` assigned a mock `ContinentStats[]` array — verify `component.continentStats` equals the mock
- [ ] Add test: `@Input() stats` set to `null` or `undefined` — verify component does not throw

## karma.conf.js — Coverage Threshold

- [ ] In `karma.conf.js`, add a `check` block inside the existing `coverageReporter` object (after the `reporters` array, before the closing brace of `coverageReporter`)
- [ ] Set thresholds: `statements: 70`, `branches: 60`, `functions: 70`, `lines: 70` under `check.global`
- [ ] Verify that `karma-coverage` is already listed in `plugins` (it is, at line 13) — no new plugin install needed

## CI Workflow — Enable Test Step with Coverage

- [ ] In `.github/workflows/node.js.yml`, remove the commented-out line `# - run: npm test` (line 29)
- [ ] Add a new step before the test step to install Firefox on the ubuntu-latest runner: `sudo apt-get install -y firefox`
- [ ] Add a named step `Run unit tests with coverage` with command: `npx ng test --no-watch --no-progress --code-coverage --browsers=FirefoxHeadlessCustom`
- [ ] Confirm the step is inside the `steps:` block of the `build` job, after `npm run build --if-present`
- [ ] Verify that `--code-coverage` is present so `karma.conf.js` coverage thresholds are evaluated by the `check` block
