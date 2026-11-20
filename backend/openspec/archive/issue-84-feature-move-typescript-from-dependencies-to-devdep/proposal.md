# Move typescript from dependencies to devDependencies

## Overview

`package.json` lists `typescript` under `dependencies` instead of `devDependencies`.
The TypeScript compiler is a build-time tool only. The compiled output in `dist/` runs
on plain Node.js and has no runtime requirement on `typescript`. Keeping it in
`dependencies` inflates `npm ci` installs in environments that only need the production
bundle (e.g. a minimal Docker layer or a CD step that runs `npm ci --omit=dev`).
The multi-stage Dockerfile already compiles TypeScript in the `build-env` stage and
copies only `dist/` to the `run-env` stage, so fixing this classification eliminates
unnecessary compiler installation in production contexts.

## Issues

### Issue 1 — typescript misclassified as a runtime dependency

**File:** `package.json` (line 25)
**Problem:** `typescript` is listed under `dependencies`, meaning it is installed in
production environments. It is only needed to compile `.ts` source files to `.js`
output in `dist/`. At runtime the compiled JavaScript is executed directly by Node.js
with no dependency on the TypeScript compiler.

**Fix:**
```json
// Before (package.json — dependencies section)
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

// After (package.json — dependencies and devDependencies sections)
"dependencies": {
  "cors": "^2.8.5",
  "dotenv": "^16.6.1",
  "envalid": "^8.0.0",
  "express": "5.2.1",
  "node-schedule": "^2.1.1",
  "typescript-logging": "^2.1.0",
  "typescript-logging-category-style": "^2.1.0",
  "typescript-logging-log4ts-style": "^2.1.0"
},
"devDependencies": {
  "@types/cors": "^2.8.17",
  "@types/express": "^4.17.23",
  "@types/jest": "30.0.0",
  "@types/node": "^24.1.3",
  "@types/node-schedule": "^2.1.6",
  "@types/supertest": "7.2.0",
  "jest": "30.4.2",
  "nodemon": "^3.0.3",
  "supertest": "7.2.2",
  "ts-jest": "29.4.11",
  "ts-node": "^10.9.2",
  "typescript": "5.6.3"
}
```

After editing `package.json`, run `npm install` to regenerate `package-lock.json`
with the corrected placement, then verify the build and tests pass.
