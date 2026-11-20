# Tasks: Issue #118

## Dependency Correction

- [ ] In `package.json`, move `"express": "^4.21.1"` from `devDependencies` to `dependencies`
- [ ] Verify `helmet` remains under `dependencies` (already present at line 50 — confirm no regression)
- [ ] Run `npm ci --omit=dev` locally and confirm `express` and `helmet` are present in `node_modules`

## Code Documentation

- [ ] In `server.js` line 17, add an inline comment on the `styleSrc` directive explaining that `'unsafe-inline'` is required by Ionic/Angular ViewEncapsulation and flagging it as a future hardening candidate

## Verification — Static Analysis

- [ ] Confirm `helmet()` call appears before `express.static` in `server.js` (currently lines 10–21 vs line 24 — verify order is intact after any edits)
- [ ] Confirm `scriptSrc` still includes `https://www.google-analytics.com`
- [ ] Confirm `connectSrc` still includes `https://disease.sh`
- [ ] Confirm `hsts` config has `maxAge: 31536000` and `includeSubDomains: true`

## Verification — Runtime (Docker)

- [ ] Build the production Docker image: `docker build -t covid19-hub-ionic:test .`
- [ ] Start the container: `docker run --rm -p 8080:8080 covid19-hub-ionic:test`
- [ ] Issue a request and confirm `Content-Security-Policy` header is present and covers `defaultSrc`, `scriptSrc`, `connectSrc`, `imgSrc`, `styleSrc`
- [ ] Confirm `Strict-Transport-Security: max-age=31536000; includeSubDomains` is present in the response
- [ ] Confirm `X-Frame-Options: SAMEORIGIN` is present in the response
- [ ] Confirm `X-Content-Type-Options: nosniff` is present in the response
- [ ] Confirm the container starts successfully (i.e. `express` is available at runtime after the dependency fix)

## Issue Closure

- [ ] All acceptance criteria in issue #118 confirmed met
- [ ] Close issue #118 referencing the verification results
