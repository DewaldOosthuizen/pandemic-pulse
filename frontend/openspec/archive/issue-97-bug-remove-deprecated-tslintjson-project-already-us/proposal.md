# Remove Deprecated tslint.json — Issue #97

## Overview

The repository root contains a `tslint.json` that was never removed after the project
migrated to ESLint (`@angular-eslint`). TSLint reached end-of-life in December 2020 and
`codelyzer` (its Angular rule-set companion) was last released in 2021. Neither package
appears in `package.json` devDependencies — the file is therefore a dead artefact that
adds confusion about which linter is authoritative and introduces long-term supply-chain
risk via any transitive installation. The `angular.json` lint architect target already
points exclusively to `@angular-eslint/builder:lint`, so deletion is safe with no other
changes required to the build pipeline.

## Issues

### Issue 1 — Orphaned tslint.json at repository root

**File:** `tslint.json` (root, full file)

**Problem:**
`tslint.json` references `tslint:recommended` and the `codelyzer` rules directory.
TSLint (EOL Dec 2020) and codelyzer (last release 2021) are not installed — neither
appears in `package.json` devDependencies. The file serves no runtime purpose and
misleads contributors into believing TSLint is active.

**Fix:**

Before:
```
(repository root contains tslint.json with ~100 lines of TSLint + codelyzer rules)
```

After:
```
(file deleted — no tslint.json at repository root)
```

---

### Issue 2 — ESLint config is missing several style rules that TSLint enforced

**File:** `.eslintrc.json` (root)

**Problem:**
The current `.eslintrc.json` only carries three `@angular-eslint` selector rules.
`tslint.json` enforced additional style rules that still have value:
- `max-line-length: 140` — no equivalent in `.eslintrc.json`
- `no-console` (debug / info / time / timeEnd / trace) — not present in ESLint config
- `quotemark: single` — not present in ESLint config
- `semicolon: always` — not present in ESLint config

These gaps should be filled before `tslint.json` is deleted so no previously enforced
rule is silently dropped.

**Fix:**

Before (`typescript` overrides rules section in `.eslintrc.json`):
```json
"rules": {
  "@angular-eslint/component-class-suffix": ["error", { "suffixes": ["Page", "Component"] }],
  "@angular-eslint/component-selector": ["error", { "type": "element", "prefix": "app", "style": "kebab-case" }],
  "@angular-eslint/directive-selector": ["error", { "type": "attribute", "prefix": "app", "style": "camelCase" }]
}
```

After (add ESLint equivalents for dropped TSLint rules):
```json
"rules": {
  "@angular-eslint/component-class-suffix": ["error", { "suffixes": ["Page", "Component"] }],
  "@angular-eslint/component-selector": ["error", { "type": "element", "prefix": "app", "style": "kebab-case" }],
  "@angular-eslint/directive-selector": ["error", { "type": "attribute", "prefix": "app", "style": "camelCase" }],
  "max-len": ["error", { "code": 140 }],
  "no-console": ["warn", { "allow": ["warn", "error", "log"] }],
  "quotes": ["error", "single"],
  "semi": ["error", "always"]
}
```

Note: `@typescript-eslint/eslint-plugin` and `@typescript-eslint/parser` are already
present in devDependencies, so `@typescript-eslint/quotes` and
`@typescript-eslint/semi` can replace the base rules if TypeScript-aware behaviour is
preferred (handles template literals and interface definitions correctly).

---

### Issue 3 — angular.json lint target already uses @angular-eslint/builder (no action needed)

**File:** `angular.json` — `projects.app.architect.lint`

**Problem / Verification:**
Confirmed that `angular.json` already configures the lint architect target with
`@angular-eslint/builder:lint` and `lintFilePatterns` covering `src/**/*.ts` and
`src/**/*.html`. No TSLint builder reference exists. No change required.

**Fix:** No change. Documented here for completeness and to satisfy acceptance criteria.
