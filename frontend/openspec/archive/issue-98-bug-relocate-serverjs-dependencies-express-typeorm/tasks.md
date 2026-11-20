# Tasks: Issue #98 — Relocate server.js dependencies (express, typeorm) to devDependencies

## Investigation

- [x] Confirm express is only imported in server.js and nowhere in src/
- [x] Confirm typeorm has zero imports in src/ (grep -r "typeorm" src/ returns no matches)
- [x] Confirm @types/express is already in devDependencies (package.json line 73)

## package.json Changes

- [ ] Remove `"express": "^4.21.1"` from the `dependencies` section (line 49)
- [ ] Add `"express": "^4.21.1"` to the `devDependencies` section (alphabetically between `eslint-plugin-prefer-arrow` and `fs-extra`)
- [ ] Remove `"typeorm": "^0.3.20"` from the `dependencies` section (line 54) entirely — do not add to devDependencies

## Verification

- [ ] Run `npm install` locally to regenerate package-lock.json
- [ ] Run `npm run build` — confirm zero Angular build errors
- [ ] Run `npm run start` (ng serve) — confirm local dev server starts correctly
- [ ] Run `node server.js` — confirm static file server still resolves express
- [ ] Run `npm ci --omit=dev` in a clean directory and verify:
      - `node_modules/express` does NOT exist
      - `node_modules/typeorm` does NOT exist
- [ ] Run `npm ls express` after `npm ci --omit=dev` — confirm no production dependency listed

## Quality Gates

- [ ] No new ESLint errors (`npm run lint`)
- [ ] `package.json` remains valid JSON (validate with `node -e "require('./package.json')"`)
- [ ] `package-lock.json` committed alongside `package.json`

## Documentation / Housekeeping

- [ ] Close GitHub issue #98 once all acceptance criteria are met
- [ ] Note in PR description: typeorm was removed entirely (unused in src/), not moved to devDependencies
