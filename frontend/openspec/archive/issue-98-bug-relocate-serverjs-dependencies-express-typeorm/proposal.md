# Proposal: Relocate server.js dependencies (express, typeorm) to devDependencies

## Problem

`package.json` declares `express ^4.21.1` and `typeorm ^0.3.20` under the `dependencies`
section. This is a pure Angular/Ionic frontend application. Neither package is used at
runtime in the production Docker container:

- `express` is imported only by `server.js` (a local static-file server for dev/Heroku use).
- `typeorm` has zero imports anywhere under `src/` (confirmed via grep).

Because `npm ci --omit=dev` still installs everything under `dependencies`, both packages
(and all their transitive deps — typeorm pulls in dozens of database drivers) land in the
final production image. This inflates the image size and exposes the app to CVEs in packages
that are never called at runtime.

Notably, `@types/express ^4.17.17` is already correctly placed in `devDependencies` (line 73),
so the type stubs are fine — only the runtime package is misplaced.

## Investigation

File: server.js (lines 1–17)
  - Imports `express` from 'express' at line 1.
  - Used exclusively to serve the `dist/` folder as static files.
  - No other file in the project imports express.

src/ typeorm scan result: NO MATCHES
  - typeorm is entirely unused in the Angular frontend source tree.
  - It was likely added speculatively or left over from an earlier experiment.

## Solution

### Change 1 — package.json: move express, remove typeorm

File: package.json

Before (lines 49, 54 inside "dependencies"):

```json
"dependencies": {
  ...
  "express": "^4.21.1",
  ...
  "typeorm": "^0.3.20",
  ...
}
```

After — `express` removed from `dependencies`, added to `devDependencies`;
`typeorm` removed entirely:

```json
"dependencies": {
  "@angular/animations": "^21.2.0",
  "@angular/cdk": "^21.2.0",
  "@angular/common": "^21.2.0",
  "@angular/compiler": "^21.2.0",
  "@angular/core": "^21.2.0",
  "@angular/forms": "^21.2.0",
  "@angular/material": "^21.2.0",
  "@angular/platform-browser": "^21.2.0",
  "@angular/platform-browser-dynamic": "^21.2.0",
  "@angular/router": "^21.2.0",
  "@capacitor/android": "^7.4.5",
  "@capacitor/app": "^7.1.1",
  "@capacitor/core": "^7.4.5",
  "@capacitor/haptics": "^7.0.3",
  "@capacitor/keyboard": "^7.0.4",
  "@capacitor/status-bar": "^7.0.4",
  "@ionic/angular": "^8.7.17",
  "@ngneat/elf": "^2.5.1",
  "@ngneat/elf-devtools": "^1.3.0",
  "@ngneat/elf-entities": "^5.0.2",
  "@ngneat/elf-requests": "^1.9.2",
  "chart.js": "^4.4.3",
  "country-list": "^2.3.0",
  "file-saver": "^2.0.5",
  "ionicons": "^7.0.0",
  "rxjs": "^7.8.2",
  "tslib": "^2.6.3",
  "typescript-logging": "^2.2.0",
  "typescript-logging-log4ts-style": "^2.2.0",
  "xlsx-js-style": "^1.2.0",
  "zone.js": "^0.15.1"
},
"devDependencies": {
  ...
  "express": "^4.21.1",   // <-- added here
  "@types/express": "^4.17.17",   // already here — no change
  ...
}
```

Exact npm command equivalent (for reference, do not use to implement — edit package.json directly):

```bash
npm install --save-dev express
npm uninstall typeorm
```

### Change 2 — server.js: no code change required

File: server.js — no modifications needed.
`express` remains importable during local dev because `devDependencies` are installed
by default when running `npm install` (only omitted with `--omit=dev` / `--production`).

## Acceptance Criteria

1. `express` is listed under `devDependencies` only — not in `dependencies`.
2. `typeorm` does not appear in `dependencies` or `devDependencies`.
3. `@types/express` remains in `devDependencies` unchanged.
4. `npm run start` (ng serve) still works in local dev.
5. `server.js` still resolves `express` in a local `npm install` (non-production) context.
6. A production `npm ci --omit=dev` no longer installs express or typeorm.
7. No Angular build errors (`npm run build`) introduced.
