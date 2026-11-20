# Upgrade Express 4 to Express 5 and Remove Redundant body-parser Dependency

## Overview

The project currently pins `express@^4.21.2` and lists `body-parser@^1.20.3` as an
explicit runtime dependency. Express 5 reached general availability in late 2024 and
ships async error propagation by default — uncaught promise rejections inside route
handlers are automatically forwarded to the error middleware instead of crashing the
process. This makes the codebase safer for any future async/await migration at zero
migration cost, since no deprecated Express 4 APIs (`app.del`, `res.param`, regex path
captures) are used anywhere in the codebase.

`body-parser` has been bundled into Express core since v4.16 and is already available
as `express.json()` and `express.urlencoded()`. The standalone package is dead weight:
`server.ts` already uses `express.urlencoded()` directly (line 38) but still imports
`body-parser` (line 4) and calls `bodyParser.json()` (line 37). Removing it shrinks the
dependency surface with no functional change.

---

## Issues

### Issue 1 — `body-parser` listed as runtime dependency in `package.json`

**File:** `package.json` (line 19)

**Problem:** `body-parser` is declared as a runtime dependency even though Express has
shipped an equivalent built-in since v4.16. It adds an unnecessary package to the
install footprint and widens the dependency attack surface.

**Fix:**

```json
// Before (package.json lines 18-19)
"dependencies": {
  "body-parser": "^1.20.3",

// After — entry removed entirely; express.json() replaces it
"dependencies": {
```

---

### Issue 2 — `express` version pinned to v4 in `package.json`

**File:** `package.json` (line 23) and devDependencies (line 34)

**Problem:** `express@^4.21.2` and `@types/express@^4.17.23` are pinned to the v4
major. Express 5 is the current stable release and brings async error propagation,
several security fixes, and drops deprecated APIs that are not used in this codebase.

**Fix:**

```json
// Before (package.json line 23)
"express": "^4.21.2",

// After
"express": "^5.0.0",
```

```json
// Before (package.json line 34)
"@types/express": "^4.17.23",

// After
"@types/express": "^5.0.0",
```

---

### Issue 3 — `body-parser` imported and used in `server.ts`

**File:** `src/app/server.ts` (lines 4 and 37)

**Problem:** Line 4 imports the standalone `body-parser` package and line 37 calls
`bodyParser.json()` inside `initializeMiddleware()`. The built-in `express.json()` is a
direct drop-in replacement and is already imported via the `express` import on line 3.

**Fix:**

```typescript
// Before (server.ts line 4)
import bodyParser from 'body-parser';

// After — line removed entirely
```

```typescript
// Before (server.ts line 37)
this.app.use(bodyParser.json());

// After
this.app.use(express.json());
```

The `express.urlencoded()` call on line 38 is already using the built-in and remains
unchanged.

---

### Issue 4 — Redundant `npm install` before `npm ci` in Azure workflow

**File:** `.github/workflows/master_covid19-hub-backend.yml` (lines 26-27)

**Problem:** The "Install dependencies and build" step runs `npm install` followed
immediately by `npm ci`. `npm ci` performs a clean install from `package-lock.json` and
discards everything `npm install` just wrote. The first command is wasteful and should
be removed.

**Fix:**

```yaml
# Before (lines 25-28)
    - name: Install dependencies and build
      run: |
        npm install
        npm ci
        npm run build --if-present

# After
    - name: Install dependencies and build
      run: |
        npm ci
        npm run build --if-present
```

---

### Issue 5 — `npm ci` commented out in Node.js CI workflow

**File:** `.github/workflows/node.js.yml` (lines 28-29)

**Problem:** Line 28 has `npm ci` commented out and line 29 uses `npm install` instead.
Once `package-lock.json` is regenerated after the Express 5 upgrade, `npm ci` is the
correct command for reproducible CI installs and should be restored.

**Fix:**

```yaml
# Before (node.js.yml lines 27-29)
      # The `npm ci` command can only install with an existing package-lock.json
    #  - run: npm ci
      - run: npm install

# After
      - run: npm ci
```

The comment explaining why `npm ci` was disabled can be removed once it is re-enabled.
