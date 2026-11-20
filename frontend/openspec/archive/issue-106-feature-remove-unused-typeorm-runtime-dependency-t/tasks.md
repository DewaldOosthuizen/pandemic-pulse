# Tasks: Issue #106

## Dependency Removal
- [ ] Confirm current `typeorm` location in `package.json` (dependencies vs devDependencies) by running `cat package.json | grep typeorm`
- [ ] Run `npm uninstall typeorm` in the repo root to remove the package and regenerate `package-lock.json`
- [ ] Verify `typeorm` is absent from both `dependencies` and `devDependencies` in `package.json`
- [ ] Verify `package-lock.json` contains no `typeorm` entries

## Build Verification
- [ ] Run `npm ci` cleanly after the lockfile update
- [ ] Run `npm run build` and confirm it completes with no missing-module errors related to `typeorm`
- [ ] Run `npm test` and confirm all unit tests still pass

## Security Audit
- [ ] Run `npm audit` before removal and record any `typeorm`-related advisories
- [ ] Run `npm audit` after removal and confirm those advisories are gone

## CI Validation
- [ ] Commit updated `package.json` and `package-lock.json` together in a single atomic commit
- [ ] Push branch and confirm `.github/workflows/node.js.yml` passes
- [ ] Push branch and confirm `.github/workflows/build-production.yml` passes

## Source Verification
- [ ] Search the entire `src/` tree for any `typeorm` import (`grep -r typeorm src/`) and confirm zero results
- [ ] Search `server.js` (if present) for any remaining `typeorm` usage and confirm zero results
