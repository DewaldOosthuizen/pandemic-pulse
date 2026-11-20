# ADD-002 — Unified API Response Envelope via ResourceHandler

| Field      | Value                        |
|------------|------------------------------|
| Status     | Accepted                     |
| Date       | 2025-06-02                   |
| Author     | Dewald Oosthuizen            |

---

## Context

Before the `ResourceHandler` was introduced, each route handler constructed its own
`res.json(...)` response inline. This meant:

- Success and error shapes differed between routes — some returned `{ data: ... }`,
  others `{ result: ... }` or bare objects.
- The `httpStatus` was set inconsistently: some routes always returned 200 even for
  upstream failures.
- Error logging was duplicated in every catch block with varying log levels and
  message formats.
- Consumers (the frontend, contract tests, and monitoring) could not rely on a single
  envelope shape.

The absence of a shared response abstraction also meant that changing the response
structure (e.g. adding a `requestId` field, or switching from `error: true` to an
error code) required changes across every route file.

---

## Decision

Introduce `src/app/resource-response-handling/resourceResponseHandler.ts` with a
static helper class:

```typescript
export class ResourceHandler {
  static returnSuccess<T>(message: string, response: T): ApiResponse<T>
  static returnError(message: string, error: unknown, httpStatus?: number): ApiResponse<never>
}
```

All route handlers call one of these two methods and pass the result directly to
`res.status(result.status).json(result)`. The `ApiResponse<T>` interface is the
single source of truth for the wire format:

```typescript
// src/app/types/apiResponse.ts
export interface ApiResponse<T> {
  status: number;
  message: string;
  payload?: T;
  error?: boolean;
}
```

Logging is centralised inside `ResourceHandler` — success at INFO, errors at ERROR —
so route handlers contain zero log calls.

---

## Options Considered

| Option | Description | Verdict |
|--------|-------------|---------|
| Inline `res.json` per route | Each route builds its own response | Rejected — inconsistent shapes, duplicated logging, hard to evolve |
| Express middleware that wraps `res.json` | Intercept the response object in middleware | Rejected — opaque, harder to type, non-obvious to new contributors |
| Shared helper class (chosen) | Static methods return a typed envelope | Accepted — explicit, testable, single place to evolve the wire format |

---

## Consequences

**Positive:**
- Every endpoint returns the same `{ status, message, payload?, error? }` shape —
  clients never need to special-case a route.
- Adding a field to all responses (e.g. a `requestId` or `timestamp`) requires a
  single change in `ApiResponse<T>` and one in each `ResourceHandler` method.
- Route handlers are shorter and contain only domain logic.
- `returnError` accepts `unknown` (the correct TypeScript type for caught values)
  rather than casting to `Error`.

**Negative / Trade-offs:**
- `ResourceHandler` is a static class rather than a function module. Static classes
  carry no state here, so there is no functional difference, but the pattern is
  slightly unusual in modern TypeScript. An alternative would be two exported
  functions — this can be refactored without a breaking API change.
- The `error: true` boolean in the failure envelope carries less information than an
  error code or machine-readable error type. If the API grows to require
  programmatic error differentiation by clients, the envelope will need a
  `errorCode` field (see also ADD-003 for input validation errors which already
  use HTTP 400 as a differentiation mechanism).
