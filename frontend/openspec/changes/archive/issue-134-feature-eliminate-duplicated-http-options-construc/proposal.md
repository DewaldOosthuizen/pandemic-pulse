## Overview

`StatsService.getCovidHistoricalStatsForCountry` (lines 78–108) and `getCovidContinentStats` (lines 110–132) each construct their own inline `{ headers: new HttpHeaders()…, params: new HttpParams()…, withCredentials: false }` objects, duplicating boilerplate already centralised in `AppHttpService.defaultGetOptions`. Two other methods in the same service — `getAllCovidStatsPerCountry` (line 52) and `getAllCovidStats` (line 67) — already use `this.appHttp.defaultGetOptions` correctly. The fix extends `AppHttpService` with a `getOptionsWithParams` helper that merges extra query params onto `defaultGetOptions`, then rewrites the two methods to consume it. This eliminates all inline `new HttpHeaders()` construction from `stats.service.ts` and ensures a single place to change default headers or params in future.

## Issues

### Issue 1

**File:** `src/app/stats/service/stats.service.ts`

**Problem:** `getCovidHistoricalStatsForCountry` (lines 82–91) and `getCovidContinentStats` (lines 111–117) each build an options object inline:

```typescript
// getCovidHistoricalStatsForCountry, lines 82–91
const options = {
  headers: new HttpHeaders()
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json'),
  params: new HttpParams()
    .set('ts', new Date().getTime().toString())
    .set('country', country)
    .set('days', days ? days.toString() : 'all'),
  withCredentials: false,
};
```

```typescript
// getCovidContinentStats, lines 111–117
const options = {
  headers: new HttpHeaders()
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json'),
  params: new HttpParams().set('ts', new Date().getTime().toString()),
  withCredentials: false,
};
```

Both manually replicate the exact same `Content-Type`/`Accept` headers and `withCredentials: false` that `AppHttpService.defaultGetOptions` already provides (lines 47–51 of `app-http.service.ts`). The `ts` param is also duplicated logic — `defaultGetOptions` computes it via `this.timeStampParam` (line 49 / line 147–149). Additionally, the current `defaultGetOptions` setter recomputes `new HttpParams()` on every access, which means `getOptionsWithParams` must set params on a fresh base each call (not mutate a shared instance).

**Fix:** Add a `getOptionsWithParams(extra: { [key: string]: string })` method to `AppHttpService` that reads a fresh `defaultGetOptions`, casts its `params` to `HttpParams`, applies each extra key/value via `.set()`, and returns a new object spreading the base. Then rewrite both `StatsService` methods to call `this.appHttp.getOptionsWithParams(...)` instead of building inline objects. The `ts` param comes from `defaultGetOptions` automatically, so the callers no longer set it.

After the fix, `stats.service.ts` will have zero inline `new HttpHeaders()` or `new HttpParams()` calls — all HTTP option construction flows through `AppHttpService`.

### Issue 2

**File:** `src/app/common/providers/app-http.service.ts`

**Problem:** `AppHttpService` centralises default headers, params, and `withCredentials` in `defaultGetOptions` (and variants), but has no method for callers that need to append extra query parameters on top of that base — forcing consumers like `StatsService` to reimplement the base construction themselves.

**Fix:** Add a `getOptionsWithParams` method:

```typescript
getOptionsWithParams(extra: { [key: string]: string }): ReturnType<AppHttpService['defaultGetOptions']> {
  const base = this.defaultGetOptions;
  let params = (base.params as HttpParams) ?? new HttpParams();
  Object.entries(extra).forEach(([k, v]) => params = params.set(k, v));
  return { ...base, params };
}
```

This uses `defaultGetOptions` as the base (which already includes the `ts` timestamp param and JSON headers), so callers only specify the extra params they need. Because `defaultGetOptions` returns a new object on each get (property getter), the spread `{ ...base, params }` produces a safe independent copy.

### Issue 3

**File:** `src/app/common/providers/app-http.service.spec.ts`

**Problem:** No unit test covers the new `getOptionsWithParams` helper, so regressions in param merging logic would go undetected.

**Fix:** Add spec cases to `app-http.service.spec.ts`:

- Verify that `getOptionsWithParams({ country: 'ZA' })` returns an object whose `params` contain both the `ts` param (from `defaultGetOptions`) and `country=ZA`.
- Verify that calling with an empty object returns params that still contain `ts`.
- Verify that multiple extra keys are all present in the returned params.
- Verify that the returned object retains `headers` and `withCredentials` from the base (Content-Type, Accept, withCredentials: false).
