# Add Request Correlation ID Middleware (Issue #107)

## Overview

Every route module calls `getLogger()` to emit log lines, but none of those log lines carry a
per-request identifier. When multiple concurrent requests hit the server, log output from
different clients is interleaved with no way to reconstruct the lifecycle of a single request.
This change introduces a lightweight correlation-ID middleware registered in `initializeMiddleware()`
that assigns a UUID v4 to each incoming request (re-using a client-supplied `X-Request-Id` header
when present), stores it on `res.locals`, echoes it back as a response header, and makes it
accessible inside route handlers so log calls at entry and error sites can include it.

## Issues

### Issue 1 — No correlation ID assigned to incoming requests

**File:** `src/app/server.ts`
**Problem:** `initializeMiddleware()` (line 60) registers JSON parsing, URL encoding, rate
limiting, and optional CORS, but nothing generates or propagates a per-request identifier.
Log lines emitted by the global error handler (line 92) and all downstream route modules carry
no context linking them to a specific client session.
**Fix:**

```typescript
// Before (line 62, inside initializeMiddleware):
private initializeMiddleware(): void {
  log.info(() => 'Initializing middleware...');
  this.app.use(express.json());
  this.app.use(express.urlencoded({ extended: false }));
  // ... rate limiter, cors ...
}

// After — add correlation-ID middleware as the FIRST app.use() call:
import { v4 as uuidv4 } from 'uuid';

private initializeMiddleware(): void {
  log.info(() => 'Initializing middleware...');

  // Correlation ID — must be first so all subsequent middleware and handlers see it.
  this.app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
    const id = (req.headers['x-request-id'] as string | undefined) ?? uuidv4();
    req.headers['x-request-id'] = id;
    res.locals['requestId'] = id;
    res.setHeader('X-Request-Id', id);
    next();
  });

  this.app.use(express.json());
  this.app.use(express.urlencoded({ extended: false }));
  // ... rest unchanged ...
}
```

### Issue 2 — Global error handler logs without correlation ID

**File:** `src/app/server.ts`
**Problem:** The global error handler at line 90-95 calls `log.error()` with only the error
message. Because `req` is available in the handler signature, the correlation ID stored in
`res.locals.requestId` is accessible, but is not included.
**Fix:**

```typescript
// Before (line 90-95):
this.app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = err instanceof Error ? err.message : String(err);
  log.error(() => `Unhandled error: ${message}`);
  // ...
});

// After — include requestId in the error log line:
this.app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = err instanceof Error ? err.message : String(err);
  const requestId = res.locals['requestId'] ?? 'unknown';
  log.error(() => `[${requestId}] Unhandled error: ${message}`);
  // ...
});
```

### Issue 3 — Route handlers log without correlation ID

**File:** `src/app/routes/news/newsRoutes.ts`
**Problem:** Entry log at line 53 and error logs at lines 62 and 66 do not include the
correlation ID. The same pattern applies to all other route modules
(`vaccineRoutes.ts`, `statsRoutes.ts`, `quoteRoutes.ts`, `activityRoutes.ts`).
**Fix:** Read `res.locals['requestId']` at the top of each handler and prefix log calls.

```typescript
// Before (newsRoutes.ts, line 53):
log.info(() => `URL for news search: ${basePath}${safeUrl}`);

// After:
const requestId = res.locals['requestId'] ?? 'unknown';
log.info(() => `[${requestId}] URL for news search: ${basePath}${safeUrl}`);

// Before (line 66):
log.error(() => `Failed to retrieve news: ${String(err)}`);

// After:
log.error(() => `[${requestId}] Failed to retrieve news: ${String(err)}`);
```

Apply the same `[${requestId}]` prefix to the entry and error log lines in:
- `src/app/routes/vaccines/vaccineRoutes.ts`
- `src/app/routes/stats/statsRoutes.ts`
- `src/app/routes/quotes/quoteRoutes.ts`
- `src/app/routes/activities/activityRoutes.ts`

### Issue 4 — CORS allowedHeaders does not include X-Request-Id

**File:** `src/app/server.ts`
**Problem:** The `allowedHeaders` list at line 75 does not include `X-Request-Id`. Clients
that pre-set this header (e.g. mobile apps passing a session trace ID) will have the header
blocked by CORS preflight checks.
**Fix:**

```typescript
// Before (line 75):
allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],

// After:
allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Request-Id'],
```

### Issue 5 — README does not document X-Request-Id behaviour

**File:** `README.md`
**Problem:** There is no documentation describing the `X-Request-Id` request/response header,
its purpose, or how clients can supply their own ID for end-to-end tracing.
**Fix:** Add a "Request Tracing" section to `README.md` describing:
- Every response includes an `X-Request-Id` header containing a UUID v4.
- Clients may send their own `X-Request-Id` in the request; the server will echo it back.
- The ID appears in server log lines, enabling filtering by request in Azure Application Insights.
