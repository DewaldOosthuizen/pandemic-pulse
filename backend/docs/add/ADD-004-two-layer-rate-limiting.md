# ADD-004 — Two-Layer Rate Limiting: Global and Per-Route

| Field      | Value                        |
|------------|------------------------------|
| Status     | Accepted                     |
| Date       | 2025-06-02                   |
| Author     | Dewald Oosthuizen            |

---

## Context

The `/news/search` endpoint proxies requests to newsapi.org, which enforces a strict
API key quota. Every request through this backend consumes one unit of the quota.
Without rate limiting, a single client (or a misconfigured frontend) could exhaust
the daily quota in seconds, making the endpoint unavailable for all users for the
rest of the day.

Additionally, applying no protection to any route left the entire API open to
denial-of-service via request flooding — even routes that call free upstream APIs
(disease.sh, zenquotes.io) would be subject to flooding that degraded server
performance.

---

## Decision

Apply `express-rate-limit` at two levels:

**1. Global limiter** — applied via `app.use(globalLimiter)` in `server.ts` before
any route handler:

```typescript
const globalLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 30,              // 30 requests per IP per minute
  standardHeaders: true,
  legacyHeaders: false,
});
```

This protects all routes from request flooding regardless of the upstream API.

**2. News-route limiter** — applied as route-level middleware on `GET /news/search`
in `newsRoutes.ts`:

```typescript
const newsLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 5,               // 5 requests per IP per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests to /news/search. Please retry after the window expires.' },
});

router.get('/search', newsLimiter, async (req, res) => { ... });
```

Both limiters use `standardHeaders: true` (emit `RateLimit-Limit`, `RateLimit-Remaining`,
`RateLimit-Reset`) and `legacyHeaders: false` (suppress `X-RateLimit-*`).

When a limit is exceeded, Express-rate-limit returns HTTP 429 with a `Retry-After`
header automatically.

---

## Options Considered

| Option | Description | Verdict |
|--------|-------------|---------|
| No rate limiting | Trust clients to self-limit | Rejected — newsapi.org quota is exhausted in seconds under any non-trivial load |
| Single global limiter only | One limit for all routes | Rejected — a 30 req/min global limit is too loose for the news endpoint (5 req/min is more appropriate) but too restrictive for health checks and stats routes |
| API Gateway / reverse proxy (e.g. Azure APIM, nginx) | Rate limiting at infrastructure layer | Not applicable for local development; would also remove in-code visibility of limits |
| Per-route limiters only, no global | Each route has its own limit | Rejected — leaves routes without explicit limiters unprotected against flooding |
| Global + targeted per-route (chosen) | 30 req/min global baseline; 5 req/min for news | Accepted — defence in depth; news quota protection explicit in code |

---

## Consequences

**Positive:**
- newsapi.org quota is protected even if a frontend bug triggers rapid polling.
- All routes are shielded from flooding with a single middleware registration.
- Standard rate limit headers allow clients and monitoring tools to inspect the
  current window state without parsing error messages.
- Limits are visible and adjustable in source code — no infrastructure changes
  required to tune them.

**Negative / Trade-offs:**
- Limits are hardcoded values, not environment-variable-driven. Tuning for production
  vs development requires a code change. A future improvement would read
  `process.env.RATE_LIMIT_GLOBAL_MAX` and `process.env.RATE_LIMIT_NEWS_MAX`.
- The in-memory store used by `express-rate-limit` by default does not share state
  across multiple Node.js processes. If the backend is scaled horizontally (multiple
  instances), each instance maintains its own counter and the effective limit is
  multiplied by the instance count. A Redis store would be required for accurate
  cross-process limiting.
- The global limiter is registered before CORS middleware. A preflight `OPTIONS`
  request from a browser counts against the 30 req/min limit, reducing the effective
  allowance for CORS-enabled deployments.
