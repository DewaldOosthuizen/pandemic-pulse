# Tasks: Move typescript from dependencies to devDependencies

## Dependency Classification

- [ ] Remove `"typescript": "5.6.3"` from the `dependencies` section in `package.json` (line 25)
- [ ] Add `"typescript": "5.6.3"` to the `devDependencies` section in `package.json`

## Lock File Update

- [ ] Run `npm install` to regenerate `package-lock.json` reflecting the new classification

## Verification

- [ ] Confirm `npm ci --omit=dev` completes without error (typescript must not be required at runtime)
- [ ] Confirm `node dist/app.js` starts successfully after a production-only install (smoke test)
- [ ] Confirm `npm run build` (`tsc`) still succeeds with typescript available as a dev dependency
- [ ] Confirm `npm test` still passes (all Jest suites green)
