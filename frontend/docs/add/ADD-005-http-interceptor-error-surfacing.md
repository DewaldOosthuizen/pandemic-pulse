# ADD-005 — HTTP Interceptor for Global Error Surfacing

| Field      | Value                          |
|------------|--------------------------------|
| Status     | Accepted                       |
| Date       | 2022-03-01                     |
| Author     | Dewald Oosthuizen              |
| Relates to | ADD-003 (ELF state management) |

---

## Context

Prior to issue-86, the Angular `HttpClient` used throughout the app had no
centralised error handling. Individual services used `.subscribe()` without error
callbacks or used `catchError` inconsistently. HTTP failures were silently swallowed
— the app would appear to hang with no user feedback and no console trace.

This was a systemic gap: every new service added the same risk of swallowed errors
without any enforcement mechanism.

---

## Decision

A global `AppHttpInterceptor` (implements `HttpInterceptor`) is registered in
`AppModule` via the multi-provider token:

```typescript
{ provide: HTTP_INTERCEPTORS, useClass: AppHttpInterceptor, multi: true }
```

The interceptor wraps `next.handle(req)` in a `catchError` pipe that:
1. Logs the HTTP status, URL, and message to `console.error`.
2. Handles the `status === 0` case (network-level failure: offline, CORS, DNS)
   with a distinct log message.
3. Re-throws the error via `throwError(() => err)` so individual services and
   components can still add domain-specific error handling if needed.

The interceptor is a safety net, not a replacement for service-level error handling.
Services that return `Observable` pipelines (e.g. `StatsService`) still use
`catchError` + `handleError` via `AppHttpService` for domain-specific fallback
values.

---

## Options Considered

| Option | Description | Verdict |
|--------|-------------|---------|
| No global handler | Each service handles its own errors | Rejected — inconsistent, error-prone |
| Global handler that swallows errors | Log and return EMPTY | Rejected — callers lose the ability to react |
| Global handler that re-throws | Log and rethrow; services add their own handling | Accepted |
| Error notification service | Interceptor dispatches to a toast/snackbar service | Deferred — valid UX improvement; not implemented yet |

---

## Consequences

Positive:
- Every HTTP failure produces a console trace with status code and URL, regardless
  of whether the calling service has its own error handler.
- Network-level failures (`status === 0`) are explicitly identified.
- Services that return Observables can still provide typed fallback values via
  `catchError` without duplicating the logging concern.

Negative / Trade-offs:
- Errors are logged to the browser console only; there is no user-visible feedback
  (toast, error banner). This remains a UX gap.
- The interceptor only handles `HttpErrorResponse`. Non-HTTP errors (e.g. a parse
  failure in a `.pipe(map(...))`) are not caught here.
