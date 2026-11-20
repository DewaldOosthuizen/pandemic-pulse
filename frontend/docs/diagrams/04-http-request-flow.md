# 04 — HTTP Request Lifecycle

Every `HttpClient` call in the app passes through `AppHttpInterceptor` before
reaching the backend, and through `AppHttpService.handleError` for domain-level
fallbacks on Observable-returning service methods.

```mermaid
sequenceDiagram
    participant Comp as Component
    participant Svc as Service (Stats/News)
    participant AHS as AppHttpService
    participant Int as AppHttpInterceptor
    participant Backend as Express Backend API

    Comp->>Svc: call (e.g. getAllCovidStats())
    Svc->>AHS: defaultGetOptions (headers, timestamp param)
    Svc->>Int: HttpClient.get(url, options)
    Int->>Backend: Forward request

    alt HTTP 200 OK
        Backend-->>Int: ApiResponse<T> { status:200, payload }
        Int-->>Svc: response
        Svc->>Svc: map(response.payload)
        Svc-->>Comp: Observable<T> with payload
    else HTTP 4xx / 5xx
        Backend-->>Int: HttpErrorResponse
        Int->>Int: console.error([HTTP status] url, message)
        Int->>Svc: throwError(() => err)
        Svc->>AHS: handleError('methodName', fallbackValue)
        AHS-->>Comp: Observable<fallback> (e.g. empty array)
    else Network failure (status === 0)
        Backend--xInt: No response (offline / CORS / DNS)
        Int->>Int: console.error('[HTTP] Network error')
        Int->>Svc: throwError(() => err)
        Svc->>AHS: handleError('methodName', fallbackValue)
        AHS-->>Comp: Observable<fallback>
    end
```

### Notes

- `AppHttpService.defaultGetOptions` appends a `ts` (timestamp) query parameter
  to every GET request to prevent stale cache responses from intermediate proxies.
- `AppHttpService.handleError<T>(context, fallback)` is an RxJS operator factory
  that logs the error with context and returns `of(fallback)` — keeping the
  Observable stream alive for the component.
- `NewsService.searchNews()` is intentionally void and does not use `handleError`.
  It writes directly to `newsStore` inside `.subscribe({ error })`. This is
  documented as a deliberate pattern in the source.
