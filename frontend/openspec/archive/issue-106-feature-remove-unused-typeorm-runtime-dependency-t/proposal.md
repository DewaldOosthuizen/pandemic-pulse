## Overview

`typeorm` (v0.3.20) was previously declared as a runtime `dependency` in `package.json` for this purely frontend Angular/Ionic application. It has no use in a browser-side codebase — it is a Node.js ORM designed for backend database access. Shipping it as a runtime dependency inflates the npm install footprint, risks ORM internals being picked up by the Angular bundler, and expands the supply-chain attack surface. Note: issue #98 already relocated `typeorm` from `dependencies` to `devDependencies` (as part of the Express static server fix). This changeset completes the cleanup by fully removing `typeorm` from the project — it is not needed even as a dev dependency since no source file imports or uses it.

## Issues

### Issue 1
**File:** `package.json`
**Problem:** `typeorm` appears in `devDependencies` after issue #98 relocated it from `dependencies`. It is not imported anywhere in the Angular/Ionic source tree (`src/`) and serves no build, test, or tooling purpose in this frontend project.
**Fix:** Remove the `typeorm` entry from `devDependencies` entirely. Run `npm uninstall typeorm` so that `package-lock.json` transitive entries are also pruned.

### Issue 2
**File:** `.github/workflows/node.js.yml`
**Problem:** The CI workflow runs `npm ci` which installs all dependencies including `typeorm`. Once `typeorm` is removed from `package.json`, the lockfile must be regenerated so the workflow does not attempt to install a package that no longer exists in `package.json`.
**Fix:** After running `npm uninstall typeorm` locally, commit the updated `package.json` and `package-lock.json` together. The workflow requires no structural changes — it will simply install fewer packages.

### Issue 3
**File:** `.github/workflows/build-production.yml`
**Problem:** Same as Issue 2 — this workflow also runs `npm ci` and is affected by lockfile consistency.
**Fix:** The regenerated `package-lock.json` from Issue 1 covers this workflow as well. No structural change to the YAML is needed.
