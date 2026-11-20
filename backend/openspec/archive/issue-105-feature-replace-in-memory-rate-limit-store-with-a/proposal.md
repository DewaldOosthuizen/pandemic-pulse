# Proposal: Replace In-Memory Rate-Limit Store with a Distributed Store

## Overview

Both rate limiters — `globalLimiter` (30 req/IP/60s) in `server.ts` and `newsSearchLimiter`
(5 req/IP/60s) in `newsRoutes.ts` — use the default `MemoryStore` from `express-rate-limit`.
When Azure App Service scales the backend to multiple instances each instance maintains an
independent counter, effectively multiplying the permitted request rate by the number of running
instances and making the news-search limiter trivially bypassable. The fix introduces a new
`rateLimitStoreConfig.ts` module that provides a true per-key singleton store backed by Redis
when `APPSETTING_REDIS_URL` is set, falling back to the default `MemoryStore` for single-instance
or local environments. A `Map<string, Store>` keyed by limiter name guarantees that each limiter
gets one stable store object for the lifetime of the process, preventing redundant client creation
and connection leaks.

---

## Issues

### Issue 1

**File:** `src/app/server.ts`
**Problem:** `globalLimiter` (lines 11-16) is constructed with no `store` option, so it uses
`MemoryStore`. Each Azure App Service instance tracks its own counter independently.
**Fix:** Pass `store: getRateLimitStore('global')` to the `rateLimit(...)` call. Import
`getRateLimitStore` from the new `rateLimitStoreConfig.ts` module.

Before:
```typescript
// src/app/server.ts  lines 4, 11-16
import rateLimit from 'express-rate-limit';

const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});
```

After:
```typescript
import rateLimit from 'express-rate-limit';
import { getRateLimitStore } from './config/rateLimitStoreConfig';

const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  store: getRateLimitStore('global'),
});
```

---

### Issue 2

**File:** `src/app/routes/news/newsRoutes.ts`
**Problem:** `newsSearchLimiter` (lines 29-35) is constructed with no `store` option, so it uses
`MemoryStore`. The 5 req/IP/60s ceiling is per-instance, not per-deployment.
**Fix:** Pass `store: getRateLimitStore('news-search')` to the `rateLimit(...)` call. Import
`getRateLimitStore` from `rateLimitStoreConfig.ts`.

Before:
```typescript
// src/app/routes/news/newsRoutes.ts  lines 2, 29-35
import rateLimit from 'express-rate-limit';

export const newsSearchLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: JSON.stringify({ error: 'Too many requests to /news/search. Please retry after the window expires.' }),
});
```

After:
```typescript
import rateLimit from 'express-rate-limit';
import { getRateLimitStore } from '../../config/rateLimitStoreConfig';

export const newsSearchLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: JSON.stringify({ error: 'Too many requests to /news/search. Please retry after the window expires.' }),
  store: getRateLimitStore('news-search'),
});
```

---

### Issue 3

**File:** `src/app/config/rateLimitStoreConfig.ts` (new file)
**Problem:** No shared rate-limit store abstraction exists. Previous spec attempt declared a
`redisStore` singleton variable but never assigned it, causing `buildRedisStore` to be called on
every `getRateLimitStore` invocation — leaking a new Redis client and `RedisStore` instance each
time.
**Fix:** Implement `getRateLimitStore(limiterName: string)` backed by a `Map<string, Store>`. On
first call for a given `limiterName`, construct one `createClient()` instance, call
`client.connect()` exactly once, wrap it in a `RedisStore`, store it in the map, and return it.
On subsequent calls for the same name, return the cached instance directly. When
`APPSETTING_REDIS_URL` is not set, return `undefined` so `express-rate-limit` uses its default
`MemoryStore` — preserving local/single-instance behaviour without change.

```typescript
// src/app/config/rateLimitStoreConfig.ts  (new file)
import { Store } from 'express-rate-limit';
import { getLogger } from './loggerConfig';

const log = getLogger('rateLimitStoreConfig');

// Per-limiter singleton map: keyed by limiterName, value is the constructed Store.
const storeCache = new Map<string, Store>();

export function getRateLimitStore(limiterName: string): Store | undefined {
  const redisUrl = process.env.APPSETTING_REDIS_URL;
  if (!redisUrl) {
    log.info(() => `[${limiterName}] APPSETTING_REDIS_URL not set — using MemoryStore`);
    return undefined;
  }

  if (storeCache.has(limiterName)) {
    return storeCache.get(limiterName)!;
  }

  // Dynamic imports keep redis an optional peer dependency.
  // These are evaluated at first call, not at module load time.
  const { createClient } = require('redis');
  const { RedisStore } = require('rate-limit-redis');

  const client = createClient({ url: redisUrl });
  client.connect().catch((err: unknown) => {
    log.error(() => `[${limiterName}] Redis connect error: ${String(err)}`);
  });

  const store: Store = new RedisStore({
    sendCommand: (...args: string[]) => client.sendCommand(args),
    prefix: `rl:${limiterName}:`,
  });

  storeCache.set(limiterName, store);
  log.info(() => `[${limiterName}] RedisStore singleton created (url: ${redisUrl})`);
  return store;
}
```

---

### Issue 4

**File:** `docker-compose.yml`
**Problem:** No Redis service is defined for local multi-instance testing. Developers running
`docker compose up` cannot exercise the distributed store path without a Redis container.
**Fix:** Add a `redis` service (image `redis:7-alpine`, port `6379`) and set
`APPSETTING_REDIS_URL=redis://redis:6379` in the `app` service environment.

---

### Issue 5

**File:** `src/app/config/rateLimitStoreConfig.test.ts` (new file)
**Problem:** No unit tests cover the singleton guarantee. The reviewer explicitly required a test
asserting that two calls to `getRateLimitStore('global')` with `APPSETTING_REDIS_URL` set return
the same object reference.
**Fix:** Add unit tests covering:
1. Returns `undefined` when `APPSETTING_REDIS_URL` is not set.
2. Returns a `Store` instance when `APPSETTING_REDIS_URL` is set.
3. Calling `getRateLimitStore('global')` twice returns the identical object reference (singleton).
4. Calling `getRateLimitStore('news-search')` returns a distinct object reference from
   `getRateLimitStore('global')` (per-key isolation).
5. `client.connect()` is called exactly once per limiter name regardless of call count.
