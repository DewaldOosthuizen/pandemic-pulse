# Tasks: Upgrade Express 4 to Express 5 and Remove Redundant body-parser Dependency

## Dependency Changes

- [ ] Uninstall `body-parser` runtime dependency: `npm uninstall body-parser` (file: `package.json` line 19)
- [ ] Uninstall `@types/body-parser` if present: `npm uninstall @types/body-parser 2>/dev/null; true`
- [ ] Upgrade Express to v5: `npm install express@^5` (file: `package.json` line 23)
- [ ] Upgrade Express types to v5: `npm install --save-dev @types/express@^5` (file: `package.json` line 34)
- [ ] Verify `package.json` no longer contains `body-parser` in any dependency section
- [ ] Verify `package.json` shows `express@^5` and `@types/express@^5`
- [ ] Commit the regenerated `package-lock.json` after all npm operations are complete

## Source Code Changes

- [ ] Remove `import bodyParser from 'body-parser';` from `src/app/server.ts` line 4
- [ ] Replace `this.app.use(bodyParser.json());` with `this.app.use(express.json());` in `src/app/server.ts` line 37
- [ ] Confirm `this.app.use(express.urlencoded({ extended: false }));` on line 38 is unchanged
- [ ] Run `npm run build` and confirm zero TypeScript compiler errors

## CI Workflow Fixes

- [ ] Remove the redundant `npm install` line (line 26) from `.github/workflows/master_covid19-hub-backend.yml`, keeping only `npm ci`
- [ ] Uncomment `npm ci` in `.github/workflows/node.js.yml` (line 28) and remove the `npm install` fallback (line 29)
- [ ] Remove the stale comment on line 27 of `node.js.yml` explaining why `npm ci` was disabled

## Verification

- [ ] Run `npm ci && npm run build` locally and confirm clean compile
- [ ] Smoke-test all five REST route groups with a local `docker-compose up` run
- [ ] Run `npm audit` and confirm no new high or critical advisories introduced
- [ ] Push branch and confirm both CI workflows (Node.js CI and Azure deploy) pass green
