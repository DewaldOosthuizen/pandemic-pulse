# Tasks: Remove Unused Browser-Only Dependencies (file-saver, mkdirp)

## Verification — Confirm No Source Usage

- [ ] Run `grep -r "file-saver" src/` and confirm zero matches (file: `src/`)
- [ ] Run `grep -r "mkdirp" src/` and confirm zero matches (file: `src/`)
- [ ] Run `grep -r "FileSaver\|saveAs" src/` and confirm zero matches (file: `src/`)

## Dependency Removal

- [ ] Remove `"file-saver": "^2.0.5"` from `dependencies` in `package.json` (file: `package.json`, line 24)
- [ ] Remove `"mkdirp": "^3.0.1"` from `dependencies` in `package.json` (file: `package.json`, line 25)
- [ ] Regenerate `package-lock.json` by running `npm uninstall file-saver mkdirp` or `npm install` after manual edit (file: `package-lock.json`)
- [ ] Confirm `node_modules/file-saver` and `node_modules/mkdirp` are no longer present after `npm ci`

## Build and Test Validation

- [ ] Run `npm ci` and confirm it completes without error
- [ ] Run `npm run build` (tsc) and confirm zero TypeScript compilation errors
- [ ] Run `npm test` and confirm all tests pass with 0 failures

## Docker Image Validation

- [ ] Build the Docker image and confirm the build succeeds without error
- [ ] Verify the final production image size is reduced compared to the previous build
- [ ] Confirm `file-saver` and `mkdirp` packages are absent from the image's `node_modules`

## Audit Surface Reduction

- [ ] Run `npm audit` on the updated dependency tree and confirm no new vulnerabilities introduced
- [ ] Confirm the total number of audit advisories is reduced (transitive dependencies of both packages removed)
