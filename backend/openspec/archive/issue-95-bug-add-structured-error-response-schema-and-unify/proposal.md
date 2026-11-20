## Overview

`ResourceHandler.returnError` and `returnSuccess` each return ad-hoc object literals with no shared TypeScript interface enforcing their shape. This means the frontend must handle at least two divergent response structures and is one unhandled exception away from receiving Express's raw HTML error page. The fix is to introduce a single `ApiResponse<T>` interface, wire both `ResourceHandler` methods to return it, replace the `JSON.parse` smell in the health endpoint with a typed object literal, and register a global Express error handler in `server.ts` as the last middleware so all unhandled exceptions are caught and serialised into the same envelope.

## Issues

### Issue 1

**File:** `src/app/types/apiResponse.ts` (new file)
**Problem:** No shared TypeScript interface exists to enforce the response envelope shape, allowing `returnError` and `returnSuccess` to drift independently over time.
**Fix:** Create and export `ApiResponse<T>`:

```typescript
// before: no file exists

// after
export interface ApiResponse<T = unknown> {
  status: number;
  message: string;
  payload?: T;
  error?: boolean;
}
```

### Issue 2

**File:** `src/app/resource-response-handling/resourceResponseHandler.ts`
**Problem:** `returnError` (line 12) returns `{ status: httpStatus, message: apiMessage }` and `returnSuccess` (line 20) returns `{ status: 200, message: apiMessage, payload: response }`. Both are untyped object literals. The `response` parameter of `returnSuccess` is typed as `JSON` which is overly narrow and semantically incorrect — `JSON` is a global utility object, not a type alias for arbitrary serialisable values.
**Fix:** Import `ApiResponse<T>` and update both methods:

```typescript
// before
public static returnError(apiMessage: string, error: any, httpStatus: number = 500) {
  ...
  return { status: httpStatus, message: apiMessage };
}

public static returnSuccess(apiMessage: string, response: JSON) {
  ...
  return { status: 200, message: apiMessage, payload: response };
}

// after
import { ApiResponse } from '../types/apiResponse';

public static returnError(apiMessage: string, error: any, httpStatus: number = 500): ApiResponse<never> {
  ...
  return { status: httpStatus, message: apiMessage, error: true };
}

public static returnSuccess<T = unknown>(apiMessage: string, response: T): ApiResponse<T> {
  ...
  return { status: 200, message: apiMessage, payload: response };
}
```

### Issue 3

**File:** `src/app/routes/stats/statsRoutes.ts`
**Problem:** The health endpoint (line 22) passes `JSON.parse('{ "status": "up" }')` as the payload — a runtime parse of a string literal that bypasses type safety and is unnecessarily fragile.
**Fix:** Replace with a typed inline object:

```typescript
// before
.send(ResourceHandler.returnSuccess('Application is up and running', JSON.parse('{ "status": "up" }')));

// after
.send(ResourceHandler.returnSuccess<{ status: string }>('Application is up and running', { status: 'up' }));
```

### Issue 4

**File:** `src/app/server.ts`
**Problem:** `registerRoutes()` (line ~65) registers application routes but there is no global error-handling middleware. Any unhandled exception that reaches Express will produce a raw HTML 500 page instead of a consistent `ApiResponse` JSON envelope.
**Fix:** Add a global Express error handler as the last `app.use()` inside `registerRoutes()`:

```typescript
// before
private registerRoutes() {
  log.info(() => 'Registering routes...');
  this.app.use(this.routes);
}

// after
import { ApiResponse } from './types/apiResponse';

private registerRoutes() {
  log.info(() => 'Registering routes...');
  this.app.use(this.routes);
  // Global error handler — must be registered last, after all routes.
  this.app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    log.error(() => `Unhandled error: ${err.message}`);
    const body: ApiResponse<never> = { status: 500, message: 'An unexpected error occurred', error: true };
    res.status(500).json(body);
  });
}
```
