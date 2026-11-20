# ADD-006 — AJV Version Scoping to Resolve ESLint 8 / Angular 21 Clash

| Field      | Value                                    |
|------------|------------------------------------------|
| Status     | Accepted                                 |
| Date       | 2026-06-02                               |
| Author     | Dewald Oosthuizen                        |
| Relates to | ADD-007 (ChromeHeadless CI test runner)  |

---

## Context

`@angular-devkit/core@21` depends on `ajv@^8`. ESLint 8's internal `@eslint/eslintrc`
package depends on `ajv@^6`. When npm resolves both, the `^8` constraint wins the
root `node_modules/ajv` slot and AJV v8 is hoisted project-wide.

`@eslint/eslintrc` then loads AJV v8 (found at root) instead of the expected v6 API,
causing a fatal crash on startup:

```
NOT SUPPORTED: option missingRefs.
TypeError: Cannot set properties of undefined (setting 'defaultMeta')
```

This crash blocked `npm run lint` and, once the lint step was added to CI, broke the
Node.js CI pipeline entirely.

A flat `"overrides": { "ajv": "^8.18.0" }` entry already existed in `package.json`
(added to satisfy `@angular-devkit/core`), which exacerbated the problem by forcing
AJV v8 everywhere unconditionally.

---

## Decision

Remove the flat `ajv` override and replace it with scoped overrides:

```json
"overrides": {
  "@angular-devkit/core": { "ajv": "^8.18.0" },
  "@angular-devkit/architect": { "ajv": "^8.18.0" },
  "@eslint/eslintrc": { "ajv": "^6.12.6" }
}
```

This causes npm to:
- Hoist AJV v8 for `@angular-devkit/core` and `@angular-devkit/architect` (which
  require it).
- Nest AJV v6 inside `node_modules/@eslint/eslintrc/node_modules/ajv/` so
  `@eslint/eslintrc` resolves its own compatible version.

The `require('ajv')` call inside `@eslint/eslintrc/dist/eslintrc.cjs` now finds
v6 in its local `node_modules` before falling back to the root, eliminating the
version conflict.

---

## Options Considered

| Option | Description | Verdict |
|--------|-------------|---------|
| Upgrade to ESLint 9 + flat config | Migrate to `eslint.config.js`; ESLint 9 uses AJV v8 | Deferred — large migration; `@angular-eslint@21` supports it but all config must be rewritten |
| Pin Node to v18 in CI | ESLint 8 + AJV conflict only manifests on newer Node | Rejected — Node 18 EOL approaching; not a fix, just a deferral |
| Scoped npm overrides | Force AJV v6 only under `@eslint/eslintrc` | Accepted |

---

## Consequences

Positive:
- `npm run lint` and CI lint step run cleanly on Node 22.
- No changes to `@angular-eslint` configuration or `.eslintrc.json`.
- The scoped override is self-documenting in `package.json`.

Negative / Trade-offs:
- npm `overrides` is npm-specific; Yarn or pnpm users need equivalent configuration.
- This is a workaround, not a root fix. The correct long-term path is migrating to
  ESLint 9 flat config when the team has bandwidth (see ADD-001 for the related
  Angular standalone migration debt).
- The nested AJV v6 installation adds ~30 KB to `node_modules`.
