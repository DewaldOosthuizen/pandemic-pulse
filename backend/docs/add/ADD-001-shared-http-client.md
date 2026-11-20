# ADD-001 — Shared Typed HTTP Client Using Node Built-in `https`

| Field      | Value                        |
|------------|------------------------------|
| Status     | Accepted                     |
| Date       | 2025-06-02                   |
| Author     | Dewald Oosthuizen            |

---

## Context

Every route handler in the original codebase repeated the same pattern: construct
an `https.get` call, accumulate response chunks, JSON-parse the result, and handle
timeout and error events. This pattern appeared verbatim in five route modules:
`statsRoutes.ts`, `vaccineRoutes.ts`, `newsRoutes.ts`, `quoteRoutes.ts`, and
`activityGeneratorRoutes.ts`.

The duplication caused several problems:

- Timeout behaviour was inconsistent between routes (some routes had no timeout at all).
- Error handling was ad-hoc — some routes handled stream errors, others did not.
- The JSON parse step was unguarded in several routes, causing unhandled rejections on
  malformed upstream responses.
- The `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` environment variable needed to be read
  in every route rather than once in a shared location.
- Adding or fixing any aspect of outbound HTTP (e.g. stricter typing, redirect
  handling) required changes across five files.

This violated the DRY principle and the Single Responsibility Principle: route
handlers were responsible for both HTTP mechanics and business logic.

---

## Decision

Extract all outbound HTTP mechanics into a single shared helper:
`src/app/http/httpClient.ts`, exposing one function:

```typescript
export function getJson<T>(url: string, timeoutMs?: number): Promise<HttpResponse<T>>
```

Where `HttpResponse<T>` is `{ statusCode: number; body: T }`.

The helper owns:
- Chunk accumulation (`res.on('data')`)
- JSON parsing with a descriptive error on failure
- Request timeout via `req.setTimeout` (defaults to `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` or 30 000 ms)
- Stream and request error forwarding

Route handlers become a single `await getJson<UpstreamType>(url)` call.

The timeout is resolved lazily at call time (not at module load) so that `dotenv`
has already populated `process.env` before the value is read.

---

## Options Considered

| Option | Description | Verdict |
|--------|-------------|---------|
| Keep per-route `https.get` boilerplate | No change — each route manages its own HTTP calls | Rejected — duplication, inconsistent timeouts, untestable in isolation |
| Adopt `axios` | Popular third-party HTTP client | Rejected — adds a production dependency for functionality already available in the Node.js built-in `https` module; introduces an external CVE surface |
| Use `node-fetch` / native `fetch` (Node 18+) | Modern fetch API | Rejected — `fetch` was not stable across all Node 24 minor versions at the time; the built-in `https` module has no additional dependencies and is deterministic |
| Shared `https` helper (chosen) | Typed wrapper over Node `https.get` | Accepted — zero new dependencies, consistent timeout and error semantics, testable via nock |

---

## Consequences

**Positive:**
- All upstream HTTP mechanics live in one place — fixes and improvements propagate to every route automatically.
- Timeout configuration is centralised and respects the environment variable once for all routes.
- nock intercepts `https.get` directly, so contract tests exercise the actual code path.
- TypeScript generics (`getJson<T>`) enforce that callers declare the expected upstream shape.

**Negative / Trade-offs:**
- The helper only supports GET requests. If a future route requires POST (e.g. a search
  API that uses a request body), `httpClient.ts` must be extended.
- Response redirect following is not implemented — if an upstream API redirects,
  the helper rejects rather than following the redirect.
