# Proposal: Issue #102 — Add helmet middleware for secure HTTP response headers

## Overview

The Express server (`src/app/server.ts`) does not set any security-oriented HTTP response headers.
Headers such as `X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`,
`Referrer-Policy`, and `Content-Security-Policy` are absent, leaving the API surface exposed to
clickjacking, MIME-sniffing, and protocol downgrade attacks. This is especially relevant because
API responses are consumed indirectly by browsers via the companion Ionic/Capacitor front-end, and
their absence will flag as vulnerabilities in automated OWASP/Trivy/Snyk scans of the Azure
deployment. The fix is to install the `helmet` package (v5+ ships its own TypeScript types) and
register `helmet()` as the first middleware in `initializeMiddleware()`, before `globalLimiter`
and all other middleware.

## Issues

### Issue 1

**File:** `package.json`
**Problem:** `helmet` is not listed as a production dependency. Without it the security headers
cannot be applied.
**Fix:** Add `helmet` to the `dependencies` section. Because helmet v5+ ships its own TypeScript
types, no `@types/helmet` devDependency is required.

Before:
```json
"dependencies": {
  "cors": "^2.8.5",
  "dotenv": "^16.6.1",
  ...
}
```

After:
```json
"dependencies": {
  "cors": "^2.8.5",
  "dotenv": "^16.6.1",
  "helmet": "^8.0.0",
  ...
}
```

### Issue 2

**File:** `src/app/server.ts`
**Problem:** `initializeMiddleware()` (lines 60-84) registers `express.json()`,
`express.urlencoded()`, and `globalLimiter` but applies no security headers middleware. Any
response — including error responses emitted before the rate-limiter fires — will lack the
expected security headers.
**Fix:** Import `helmet` at the top of the file (line 4, alongside existing imports) and call
`this.app.use(helmet())` as the very first statement inside `initializeMiddleware()`, before
`express.json()` on line 62. This guarantees every response, regardless of the code path,
receives the security headers.

Before (lines 1-5):
```typescript
import cors from 'cors';
import dotenv, { DotenvConfigOutput } from 'dotenv';
import express from 'express';
import rateLimit from 'express-rate-limit';
```

After:
```typescript
import cors from 'cors';
import dotenv, { DotenvConfigOutput } from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
```

Before (`initializeMiddleware`, lines 60-65):
```typescript
private initializeMiddleware(): void {
  log.info(() => 'Initializing middleware...');
  this.app.use(express.json());
  this.app.use(express.urlencoded({ extended: false }));
  log.info(() => 'Global rate limiter registered (30 req/IP/60s)');
  this.app.use(globalLimiter);
```

After:
```typescript
private initializeMiddleware(): void {
  log.info(() => 'Initializing middleware...');
  this.app.use(helmet());
  log.info(() => 'Helmet security headers registered');
  this.app.use(express.json());
  this.app.use(express.urlencoded({ extended: false }));
  log.info(() => 'Global rate limiter registered (30 req/IP/60s)');
  this.app.use(globalLimiter);
```
