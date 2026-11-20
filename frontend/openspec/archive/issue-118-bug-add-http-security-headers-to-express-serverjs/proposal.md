# Proposal: Issue #118 — HTTP Security Headers on Express server.js

## Overview

The Express production server (`server.js`) originally served the Angular SPA with no HTTP
security headers. `helmet` has since been installed and configured in `server.js`, providing a
Content-Security-Policy, HSTS, X-Frame-Options, X-Content-Type-Options, and other defaults. The
helmet middleware is correctly placed before `express.static`, so all responses — including static
asset responses — carry the headers. Two gaps remain before the issue can be closed: (1) `express`
is declared under `devDependencies` in `package.json` instead of `dependencies`, meaning it will
be absent from a production Docker image built with `npm ci --omit=dev`; (2) the known trade-off
of `'unsafe-inline'` in `styleSrc` should be documented in code comments for future hardening.

## Issues

### Issue 1

**File:** `package.json`
**Problem:** `express` is listed under `devDependencies` (line 82). `server.js` is the production
runtime entry point used by the Docker container. A production `npm ci --omit=dev` install will
not include `express`, causing the container to fail to start.
**Fix:** Move the `express` entry from `devDependencies` to `dependencies` so it is available at
runtime. `helmet` is already correctly placed under `dependencies` (line 50) and requires no
change.

Before (devDependencies section, line 82):
```json
"express": "^4.21.1",
```

After (dependencies section, alongside helmet):
```json
"express": "^4.21.1",
```
(Entry removed from `devDependencies` and added to `dependencies`.)

### Issue 2

**File:** `server.js`
**Problem:** The `styleSrc` directive includes `'unsafe-inline'` (line 17). This is a known
trade-off required by Ionic/Angular component styles, but it weakens CSP protection against
injected style-based attacks. There is no inline comment explaining why the value is present,
making it invisible to future maintainers and reviewers.
**Fix:** Add an inline comment on the `styleSrc` line documenting that `'unsafe-inline'` is
required by Ionic/Angular component encapsulation and that replacing it with hashed or nonce-based
styles is a future hardening task. No functional change to the directive value.

Before (server.js line 17):
```js
      styleSrc: ["'self'", "'unsafe-inline'"],
```

After:
```js
      // 'unsafe-inline' required by Ionic/Angular ViewEncapsulation; replace with hashes/nonces in a future hardening pass
      styleSrc: ["'self'", "'unsafe-inline'"],
```
