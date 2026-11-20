# Tasks: Issue #109

## Version & URL Corrections

- [ ] Update the Angular CLI version on line 7 of `README.md` from `17.2.0` to `21.2.0`
- [ ] Replace the Angular docs URL on line 31 from `https://angular.io/cli` to `https://angular.dev/tools/cli`

## End-to-End Tests Section

- [ ] Replace the `ng e2e` instructions in the "Running end-to-end tests" section with a note that
      e2e is not yet configured and link to the Angular CLI e2e integration guide at
      `https://angular.dev/tools/cli/end-to-end`

## Cordova Removal

- [ ] Remove the entire "Additional Steps for Cordova" sub-section (lines 79–103 of `README.md`),
      leaving only the Capacitor-based Android build steps

## Docker Documentation

- [ ] Add a new `## Docker` section to `README.md` after the Android build section
- [ ] Document the three Dockerfile build arguments: `BASE_HREF`, `ENVIRONMENT`, `PORT` with
      descriptions and example values in a Markdown table
- [ ] Include an example `docker build` command with all three `--build-arg` flags
- [ ] Include an example `docker run` command mapping the container port

## State Management Documentation

- [ ] Add a new `## State Management` section to `README.md` after the Docker section
- [ ] Describe `@ngneat/elf` as the reactive state management library used
- [ ] List all five feature-level store directories explicitly:
      `src/app/news/store/`, `src/app/stats/store/`, `src/app/virus/store/`,
      `src/app/inspirational-quotes/store/`, `src/app/activity-generator/store/`
- [ ] Explicitly note there is NO central `src/app/store/` directory — stores are co-located
      within their respective feature modules
- [ ] Note that ELF devtools are enabled in local/DEV environments and disabled in production

## Review & Acceptance

- [ ] Verify Angular CLI version in README matches `package.json` (`^21.2.0`)
- [ ] Verify Angular docs link points to `angular.dev`
- [ ] Verify all Cordova references are removed
- [ ] Verify Docker build args are documented with example values
- [ ] Verify ELF state management section accurately describes the feature-slice store pattern
- [ ] Walk through README from clone to running dev server and confirm no outdated instructions remain
