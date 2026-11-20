# Tasks: Issue #105

## Dependencies

- [ ] Add `rate-limit-redis` and `redis` as production dependencies in `package.json`
- [ ] Add `@types/redis` (if needed) as a dev dependency in `package.json`

## New Module

- [ ] Create `src/app/config/rateLimitStoreConfig.ts` with `getRateLimitStore(limiterName: string): Store | undefined`
- [ ] Implement `Map<string, Store>` singleton cache keyed by `limiterName`
- [ ] On first call for a given key: create one `redis` client, call `client.connect()` exactly once, wrap in `RedisStore`, store in map, return it
- [ ] On subsequent calls for the same key: return the cached `Store` instance without creating a new client
- [ ] When `APPSETTING_REDIS_URL` is not set: return `undefined` (express-rate-limit falls back to MemoryStore)
- [ ] Log store creation and fallback decisions via `getLogger('rateLimitStoreConfig')`

## Wiring — server.ts

- [ ] Import `getRateLimitStore` from `./config/rateLimitStoreConfig` in `src/app/server.ts`
- [ ] Add `store: getRateLimitStore('global')` to the `globalLimiter` definition (lines 11-16)

## Wiring — newsRoutes.ts

- [ ] Import `getRateLimitStore` from `../../config/rateLimitStoreConfig` in `src/app/routes/news/newsRoutes.ts`
- [ ] Add `store: getRateLimitStore('news-search')` to the `newsSearchLimiter` definition (lines 29-35)

## Infrastructure — Docker Compose

- [ ] Add a `redis` service to `docker-compose.yml` using image `redis:7-alpine` on port `6379`
- [ ] Set `APPSETTING_REDIS_URL=redis://redis:6379` in the `app` service environment block
- [ ] Ensure `app` service depends_on `redis`

## Unit Tests

- [ ] Create `src/app/config/rateLimitStoreConfig.test.ts`
- [ ] Test: returns `undefined` when `APPSETTING_REDIS_URL` is not set
- [ ] Test: returns a `Store` instance when `APPSETTING_REDIS_URL` is set
- [ ] Test: calling `getRateLimitStore('global')` twice returns the same object reference (singleton enforced)
- [ ] Test: calling `getRateLimitStore('news-search')` returns a distinct reference from `getRateLimitStore('global')` (per-key isolation)
- [ ] Test: `client.connect()` is invoked exactly once per limiter name regardless of call count

## Documentation

- [ ] Add `APPSETTING_REDIS_URL` to the environment variable reference in `README.md` (or equivalent docs), noting it is optional and its absence triggers MemoryStore fallback
