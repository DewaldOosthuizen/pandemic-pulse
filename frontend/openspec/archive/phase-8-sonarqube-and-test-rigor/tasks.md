# Tasks: Phase 8 — SonarQube and Test Rigor

## Spec Hygiene and Template Rigor

- [ ] Inventory every `*.spec.ts` file still using `NO_ERRORS_SCHEMA`.
- [ ] Remove `NO_ERRORS_SCHEMA` from specs where explicit declarations/imports are practical.
- [ ] Add justification comments to any remaining `NO_ERRORS_SCHEMA` use that must stay.

## Sonar-Driven Code Smell Cleanup

- [ ] Replace remaining `new Array(...)` constructions in active app code with typed array literals.
- [ ] Replace remaining direct `console.error(...)` usage in active app code with project logger usage.
- [ ] Reduce remaining `any` types in active app code where a concrete model is available.
- [ ] Re-run lint/build to ensure the smell cleanup does not introduce regressions.

## SonarQube Configuration

- [ ] Add a repository-local SonarQube configuration file (for example `sonar-project.properties`) aligned to the Angular/Ionic project layout.
- [ ] Add an npm script or documented command for running the SonarQube scan.
- [ ] Point SonarQube at the correct test and coverage paths for Karma/Angular output.

## Test Environment Strategy

- [ ] Document the Chrome/ChromeHeadless prerequisite for local and CI test execution.
- [ ] Add a deterministic `test:ci` or equivalent script if the project will standardize on an environment variable such as `CHROME_BIN`.
- [ ] Ensure future verification tasks reference the documented browser strategy instead of rediscovering the blocker ad hoc.

## Verification

- [ ] Run `npm run lint`.
- [ ] Run `npm run build`.
- [ ] Run the chosen browser-test command and record whether the result is green or still environment-blocked.
- [ ] Run the SonarQube scan command or, if credentials are unavailable locally, verify the repository-local scanner configuration is syntactically complete.
