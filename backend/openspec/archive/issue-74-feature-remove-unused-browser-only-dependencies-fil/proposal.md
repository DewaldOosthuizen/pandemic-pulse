# Remove Unused Browser-Only Dependencies: file-saver and mkdirp

## Overview

`package.json` lists `file-saver@^2.0.5` and `mkdirp@^3.0.1` as production
`dependencies`. Neither package is imported anywhere under `src/`. `file-saver`
is a browser-only library built around the DOM `Blob` and `<a>` APIs — it has
no meaningful behaviour in a Node.js/Express process and will silently no-op or
throw if invoked. `mkdirp` is a filesystem utility whose functionality has been
available via Node's built-in `fs.mkdirSync({ recursive: true })` since Node 10.
Both packages are installed into every production Docker image, inflating layer
size, broadening the npm audit surface, and misleading future maintainers about
actual runtime requirements.

## Issues

### Issue 1 — `file-saver` listed as production dependency with no usage in src/

**File:** `package.json` (line 24)
**Problem:** `file-saver` is a browser-only package that wraps the DOM `Blob`
and `FileSaver` APIs. It exports nothing useful in a Node.js context. No file
under `src/` imports it. Its presence in `dependencies` (rather than being
absent entirely) installs it into the production Docker image on every `npm ci`.

**Fix:**
```json
// Before (package.json, lines 19-31)
"dependencies": {
  "cors": "^2.8.5",
  "dotenv": "^16.6.1",
  "envalid": "^8.0.0",
  "express": "5.2.1",
  "file-saver": "^2.0.5",
  "mkdirp": "^3.0.1",
  "node-schedule": "^2.1.1",
  "typescript": "5.6.3",
  "typescript-logging": "^2.1.0",
  "typescript-logging-category-style": "^2.1.0",
  "typescript-logging-log4ts-style": "^2.1.0"
}

// After (package.json, lines 19-29)
"dependencies": {
  "cors": "^2.8.5",
  "dotenv": "^16.6.1",
  "envalid": "^8.0.0",
  "express": "5.2.1",
  "node-schedule": "^2.1.1",
  "typescript": "5.6.3",
  "typescript-logging": "^2.1.0",
  "typescript-logging-category-style": "^2.1.0",
  "typescript-logging-log4ts-style": "^2.1.0"
}
```

### Issue 2 — `mkdirp` listed as production dependency with no usage in src/

**File:** `package.json` (line 25)
**Problem:** `mkdirp` provides recursive directory creation. Node.js has offered
`fs.mkdirSync(path, { recursive: true })` natively since v10. No file under
`src/` imports `mkdirp`. The package is installed into the production image
needlessly.

**Fix:**
Remove the `"mkdirp": "^3.0.1"` line from `dependencies` (covered by the
combined removal in Issue 1 above).

If directory creation is ever needed in production code, use the built-in:
```typescript
// Preferred — no extra dependency required
import { mkdirSync } from 'fs';
mkdirSync(targetPath, { recursive: true });
```

### Issue 3 — Stale entries in package-lock.json after removal

**File:** `package-lock.json`
**Problem:** After removing both packages from `package.json`, `package-lock.json`
will still contain their resolved entries and the transitive closure of their
dependencies until `npm ci` or `npm install` regenerates it. Committing only a
`package.json` change without the regenerated lock file would leave the project
in an inconsistent state.

**Fix:**
Run `npm uninstall file-saver mkdirp` (which updates both files atomically) or,
after manually editing `package.json`, run `npm install` to regenerate
`package-lock.json`. Commit both files together.
