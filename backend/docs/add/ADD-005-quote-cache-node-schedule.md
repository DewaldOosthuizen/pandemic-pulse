# ADD-005 — In-Memory Quote Cache with Daily node-schedule Refresh

| Field      | Value                        |
|------------|------------------------------|
| Status     | Accepted                     |
| Date       | 2025-06-02                   |
| Author     | Dewald Oosthuizen            |

---

## Context

The `/quotes/inspirational-quotes` endpoint proxies requests to zenquotes.io.
zenquotes.io is a free public API with an undocumented but enforced rate limit.
Under normal frontend use, the quotes endpoint is called on every page load of
the COVID-19 dashboard — potentially dozens of times per minute across all users.

Calling the upstream API on every request would:

1. Risk hitting the zenquotes.io rate limit during normal use.
2. Add upstream latency (network round-trip) to every quote request.
3. Return a different quote on every call, which felt inconsistent within a single
   session — the frontend expected a stable "quote of the day" experience.

---

## Decision

Cache a random quote from zenquotes.io in memory and refresh it once per day at
midnight using `node-schedule`.

```typescript
// quoteRoutes.ts (simplified)
let cachedQuote: Quote | null = null;

async function refreshQuote(): Promise<void> {
  const { body } = await getJson<Quote[]>(ZENQUOTES_URL);
  cachedQuote = body[0] ?? null;
}

// Populate on startup
void refreshQuote();

// Refresh daily at midnight
const job = schedule.scheduleJob('0 0 * * *', () => { void refreshQuote(); });

export function cancelScheduler(): void { job.cancel(); }

router.get('/inspirational-quotes', (_req, res) => {
  if (!cachedQuote) {
    return res.status(503).json(ResourceHandler.returnError('Quote not yet available', null, 503));
  }
  return res.status(200).json(ResourceHandler.returnSuccess('Inspirational quote', cachedQuote));
});
```

The scheduler is started at module import time. `cancelScheduler()` is exported
so that test teardown can cancel the job and allow the Jest process to exit cleanly.

---

## Options Considered

| Option | Description | Verdict |
|--------|-------------|---------|
| No cache — call upstream on every request | Simplest implementation | Rejected — zenquotes.io rate limit risk; latency on every page load |
| HTTP response caching via `Cache-Control` headers | Let reverse proxy or browser cache the response | Rejected — backend is deployed on Azure App Service with no in-front caching layer; browser cache does not help server-to-upstream traffic |
| Redis / external cache | Persistent cache shared across instances | Rejected — adds infrastructure complexity for a single low-value endpoint; quote data is non-critical and stale-on-restart is acceptable |
| In-memory module-level variable + node-schedule (chosen) | Cache in process memory, refresh daily | Accepted — zero infrastructure, low complexity, deterministic refresh time |

---

## Consequences

**Positive:**
- zenquotes.io is called at most once per day per process instance, regardless of frontend traffic.
- Quote endpoint response time is sub-millisecond (memory read).
- The scheduler job is exported as `cancelScheduler()` — test files can cancel it in
  `afterAll` to prevent Jest from hanging on an open timer handle.

**Negative / Trade-offs:**
- The cache is process-local. If the server restarts, the cache is empty until the
  first `refreshQuote()` call completes. During that window the endpoint returns HTTP 503.
- In a multi-instance deployment each instance maintains its own cache and its own
  scheduler. All instances call zenquotes.io independently at midnight, which is
  acceptable for a free API but would be wasteful for a paid quota.
- The scheduler starts at module import time. In test environments this means the
  scheduled job is created whenever the module is imported, even in unit tests that
  do not test the scheduling behaviour. Tests that import `quoteRoutes` must call
  `cancelScheduler()` in `afterAll` to release the timer.
- The quote refreshes at a fixed wall-clock time (midnight UTC). If the server is in
  a timezone where midnight falls during peak traffic, a brief 503 window is possible
  while `refreshQuote()` awaits the upstream response.
