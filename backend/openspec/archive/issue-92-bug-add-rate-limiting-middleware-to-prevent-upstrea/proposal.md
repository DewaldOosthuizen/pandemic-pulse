## Overview

The Express server exposes all public routes — including `GET /news/search`, which appends `APPSETTING_NEWS_API_KEY` to every upstream NewsAPI call — without any request-rate limiting. A single client can exhaust the NewsAPI free-tier quota of 100 requests/day in seconds, denying service to all legitimate users. The fix installs `express-rate-limit`, applies a global 30 req/IP/min limiter inside `Server.initializeMiddleware()`, and adds a stricter 5 req/IP/min limiter directly on the `GET /news/search` route, ensuring 429 responses with a `Retry-After` header are returned when either threshold is exceeded.

## Issues

### Issue 1

**File:** `package.json`
**Problem:** `express-rate-limit` is absent from `dependencies`. Without the package the middleware cannot be imported at runtime.
**Fix:** Add `"express-rate-limit": "^7.5.0"` to the `dependencies` block and `"@types/express-rate-limit"` is not required because `express-rate-limit` v7 ships its own TypeScript declarations.

### Issue 2

**File:** `src/app/server.ts`
**Problem:** `initializeMiddleware()` (lines 38-57) only registers `express.json()`, `express.urlencoded()`, and optional CORS. There is no rate-limit middleware, so every route is unbounded.
**Fix:** Import `rateLimit` from `express-rate-limit` and call `this.app.use(globalLimiter)` inside `initializeMiddleware()` after the existing body-parser registrations. The global limiter should allow 30 requests per IP per 60-second window with `standardHeaders: true` and `legacyHeaders: false` so clients receive standard `RateLimit-*` and `Retry-After` headers.

### Issue 3

**File:** `src/app/routes/news/newsRoutes.ts`
**Problem:** `router.get('/search', ...)` (line 11) carries no per-route rate limit. Each call consumes one NewsAPI quota unit, making this the highest-risk endpoint; the global limiter alone is not tight enough.
**Fix:** Define a stricter `newsSearchLimiter` (5 req/IP/60 s) using `rateLimit` and mount it as the first argument to `router.get('/search', newsSearchLimiter, async (req, res) => { ... })`.

### Issue 4

**File:** `src/app/routes/news/newsRoutes.test.ts` (new file)
**Problem:** No test exists to verify that the `/news/search` endpoint returns HTTP 429 once the per-route threshold is crossed.
**Fix:** Add a Jest + Supertest integration test that fires requests in a loop up to `max + 1` times against a test Express app with a 1-request-per-window limiter override and asserts the final response is 429 with a `Retry-After` header present.
