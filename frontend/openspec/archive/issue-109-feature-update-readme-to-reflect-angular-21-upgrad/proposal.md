# Proposal: Issue #109 — Update README to Reflect Angular 21 Upgrade

## Overview

The README.md was generated when the project used Angular CLI 17.2.0 and has not been updated to
reflect the upgrade to Angular 21. It references a deprecated documentation URL (angular.io instead
of angular.dev), leaves an e2e section that has no configured runner, retains an "Additional Steps
for Cordova" sub-section that is no longer relevant (Ionic now recommends Capacitor only), and
omits two important topics contributors need: the Docker build arguments available in the Dockerfile
and the ELF-based state management pattern co-located within each feature slice. This proposal
documents six targeted corrections to README.md so that any contributor can clone the repository
and run the development server without following stale or misleading instructions.

## Issues

### Issue 1

**File:** `README.md` (line 7)

**Problem:** The generated-with line states `version 17.2.0`, which contradicts the actual
`@angular/core: ^21.2.0` and `@angular/cli: ^21.2.0` declared in `package.json`.

**Fix:** Replace the version number:

Before:
```
This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 17.2.0.
```

After:
```
This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 21.2.0.
```

---

### Issue 2

**File:** `README.md` (line 31)

**Problem:** The "Further help" section links to `https://angular.io/cli`, the old Angular
documentation domain which redirects away and will eventually be retired.

**Fix:** Replace the URL with the current Angular documentation domain:

Before:
```
go check out the [Angular CLI Overview and Command Reference](https://angular.io/cli) page.
```

After:
```
go check out the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
```

---

### Issue 3

**File:** `README.md` (lines 25–27)

**Problem:** The "Running end-to-end tests" section instructs contributors to run `ng e2e`, but no
e2e runner (Cypress, Playwright, etc.) is configured in the project. Running this command will
fail immediately and confuse new contributors.

**Fix:** Replace the section with a note that e2e testing is not yet configured:

Before:
```
## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via a platform of your choice. To use this command, you need to first add a package that implements end-to-end testing capabilities.
```

After:
```
## Running end-to-end tests

End-to-end testing is not yet configured for this project. To add e2e support, install a runner
such as [Cypress](https://www.cypress.io/) or [Playwright](https://playwright.dev/) and follow
the Angular CLI integration guide at https://angular.dev/tools/cli/end-to-end.
```

---

### Issue 4

**File:** `README.md` (lines 79–103)

**Problem:** The "Additional Steps for Cordova" sub-section documents a Cordova-based build path.
Ionic officially deprecated Cordova in favour of Capacitor. Keeping these instructions implies
Cordova is a supported build path for this project, which it is not.

**Fix:** Remove the entire "Additional Steps for Cordova" sub-section (lines 79–103). The
Capacitor steps directly above it (lines 37–77) are sufficient and accurate.

---

### Issue 5

**File:** `README.md` (after the existing "## building for android" section)

**Problem:** The Dockerfile exposes three build arguments — `BASE_HREF`, `ENVIRONMENT`, and `PORT`
— that are required to produce a working Docker image, but they are nowhere documented in README.md.
Contributors attempting to build the Docker image without this context will encounter silent build
failures or a misconfigured image.

**Fix:** Add a new "## Docker" section after the Android build section:

```markdown
## Docker

The `Dockerfile` accepts three build arguments:

| Argument     | Description                                      | Example value       |
|--------------|--------------------------------------------------|---------------------|
| `BASE_HREF`  | Base URL path for the Angular build (`--base-href`) | `/` or `/covid19/` |
| `ENVIRONMENT`| Angular build configuration to use              | `production` or `dev` |
| `PORT`       | Port the `serve` process listens on inside the container | `4203`         |

Example build command:

```bash
docker build \
  --build-arg BASE_HREF=/ \
  --build-arg ENVIRONMENT=production \
  --build-arg PORT=4203 \
  -t covid19-hub .
```

Run the container:

```bash
docker run -p 4203:4203 covid19-hub
```
```

---

### Issue 6

**File:** `README.md` (new section, after "## Docker")

**Problem:** `@ngneat/elf` is a core architectural dependency used for reactive state management
across the application, but README.md contains no mention of it. Contributors unfamiliar with ELF
will not know where to find stores, how to read state, or what pattern to follow when adding a new
feature.

**Fix:** Add a new "## State Management" section:

```markdown
## State Management

This application uses [@ngneat/elf](https://ngneat.github.io/elf/) for reactive state management.

Each feature module owns its own store, co-located within the feature directory following a
feature-slice pattern:

- `src/app/news/store/`
- `src/app/stats/store/`
- `src/app/virus/store/`
- `src/app/inspirational-quotes/store/`
- `src/app/activity-generator/store/`

There is no central `src/app/store/` directory — stores are distributed and owned by the feature
they serve. When adding a new feature, create a `store/` subdirectory inside the feature folder
and follow the existing store conventions.

ELF devtools are enabled in local and DEV environments (`developerTools: true`) and disabled in
production (`developerTools: false`).
```
