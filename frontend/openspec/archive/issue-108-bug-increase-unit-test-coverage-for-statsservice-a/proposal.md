# Proposal: Issue #108 — Increase Unit Test Coverage for StatsService and Key Components

## Overview

The repository currently sits at approximately 30% file-level test coverage. The highest-risk
files — `StatsService` (28 graph edges), `CountryStatsComponent` (23 edges), `NewsPage` (22
edges), and `VaccinePage` (17 edges) — either lack spec files entirely or have specs that only
verify construction. The `drawLineBarRadarGraph` and `drawPieGraph` methods in `StatsService`
mutate Chart.js objects in place and are completely untested. Additionally, the CI workflow
`node.js.yml` has its test step commented out and does not pass `--code-coverage`, meaning
`karma.conf.js` coverage thresholds are never evaluated. This proposal addresses all four gaps:
adding chart-method specs to `StatsService`, creating a `CountryStatsComponent` spec, adding a
coverage threshold `check` block to `karma.conf.js`, and fixing the CI workflow to actually run
tests with coverage.

---

## Issues

### Issue 1

**File:** `src/app/stats/service/stats.service.spec.ts`

**Problem:** The existing spec covers HTTP methods, store interactions, sort utilities, and helper
functions, but the two chart-drawing methods — `drawLineBarRadarGraph` (lines 121–163) and
`drawPieGraph` (lines 165–203) — have zero test coverage. Both methods mutate Chart.js `Chart`
instances, call `chart.clear()` and `chart.destroy()` on an existing chart, and construct a new
`Chart` from a `CanvasRenderingContext2D`. Because these methods return `null` when `ctx` or
`canvas` is null, there are at least two distinct code paths each that can be reached without a
real DOM.

**Fix:** Extend `stats.service.spec.ts` with a new `describe` block for chart methods. Stub
`Chart` from `chart.js` using `jasmine.createSpyObj` or by providing a mock class on
`window.Chart`. Test the four paths:
- `drawLineBarRadarGraph` when `chart` is non-null (verify `clear()` and `destroy()` are called)
- `drawLineBarRadarGraph` when `ctx` and `canvas` are null (verify return value is `null`)
- `drawPieGraph` when `chart` is non-null (verify `clear()` and `destroy()` are called)
- `drawPieGraph` when `ctx` or `canvas` is null (verify return value is `null`)

For paths that construct a new `Chart`, stub the `Chart` constructor via
`spyOn(window, 'Chart').and.returnValue(mockChartInstance)` after importing chart.js, or mock
the module at the top of the spec if the Angular test bed requires it.

---

### Issue 2

**File:** `src/app/stats/components/country-stats/country-stats.component.ts`
**Spec target:** `src/app/stats/components/country-stats/country-stats.component.spec.ts` (does not exist)

**Problem:** `CountryStatsComponent` (23 graph edges) has no spec file at all. The component
binds `@Input() stats: Stats` and `@Input() continentStats: ContinentStats[]`, uses
`StatsService`, and renders country-level data into template bindings and conditional sections
(`*ngIf` directives). Without a spec, any regression in template bindings or input handling is
invisible.

**Fix:** Create `country-stats.component.spec.ts` using `TestBed.createComponent`. Provide a
`StatsService` spy. Cover:
1. Component constructs successfully (basic smoke test).
2. `@Input() stats` bound to a mock `Stats` object — verify the component's `stats` property
   is set correctly.
3. `@Input() continentStats` bound to a mock array — verify the property is set correctly.
4. Null/undefined inputs do not throw (defensive rendering paths).

---

### Issue 3

**File:** `karma.conf.js`

**Problem:** The `coverageReporter` block (lines 28–35) configures `html` and `text-summary`
reporters but has no `check` block. Without a `check` block, Karma exits with code 0 regardless
of how low coverage falls, so the CI pipeline cannot enforce a minimum threshold.

**Fix:** Add a `check` block inside `coverageReporter`:

```js
// Before (lines 28-35):
coverageReporter: {
  dir: require('path').join(__dirname, './coverage/app'),
  subdir: '.',
  reporters: [
    { type: 'html' },
    { type: 'text-summary' }
  ]
},

// After:
coverageReporter: {
  dir: require('path').join(__dirname, './coverage/app'),
  subdir: '.',
  reporters: [
    { type: 'html' },
    { type: 'text-summary' }
  ],
  check: {
    global: {
      statements: 70,
      branches: 60,
      functions: 70,
      lines: 70
    }
  }
},
```

---

### Issue 4

**File:** `.github/workflows/node.js.yml`

**Problem:** The test step on line 29 is commented out (`# - run: npm test`). This means the
CI pipeline never runs Karma, the coverage reporter never executes, and the `check` block added
to `karma.conf.js` is never evaluated. The CI pipeline therefore provides zero test-failure
signal on every push and pull request to `master`.

**Fix:** Uncomment and replace the commented test step with a proper `ng test` invocation that
passes the flags required for headless CI and coverage reporting:

```yaml
# Before (line 29):
    # - run: npm test

# After:
      - name: Run unit tests with coverage
        run: npx ng test --no-watch --no-progress --code-coverage --browsers=FirefoxHeadlessCustom
```

The `--browsers=FirefoxHeadlessCustom` flag matches the `customLaunchers.FirefoxHeadlessCustom`
entry already defined in `karma.conf.js` (lines 42–47). The `--code-coverage` flag instructs
`@angular-devkit/build-angular` to instrument source files and pass coverage data to Karma,
which in turn evaluates the `check` block thresholds. Without `--code-coverage` the check block
is unreachable even if it is present in `karma.conf.js`.

Note: The CI runner (`ubuntu-latest`) must have Firefox installed. If it does not, add a setup
step before the test step:

```yaml
      - name: Install Firefox
        run: sudo apt-get install -y firefox
```

This step should be inserted immediately before the `Run unit tests with coverage` step.
