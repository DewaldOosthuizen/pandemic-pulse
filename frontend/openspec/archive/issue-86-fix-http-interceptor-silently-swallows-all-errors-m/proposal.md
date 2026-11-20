# Fix: HTTP Interceptor Silently Swallows All Errors

## Overview

`AppHttpInterceptor` converts every `HttpErrorResponse` into a fake success by returning
`of(err)` from its `catchError` block. This means every network failure, 404, or 500 from
the backend is silently absorbed — subscribers' `error` callbacks are never called, the
store never transitions to an error state, and users see stale or blank data with no
feedback. This is a high-priority resilience defect affecting all HTTP calls in the app.

Additionally, the `presentAlert` method and the 404-specific handler inside `catchError`
are both fully commented out, meaning the interceptor is in an incomplete, broken state.

---

## Issues

### Issue 1 — `catchError` returns `of(err)` instead of re-throwing

**File:** `src/app/common/providers/http.interceptor.service.ts` (lines 25–32)

**Problem:**
`of(err)` wraps the error object as a *success* emission. Any downstream `map` or
`subscribe` next-handler receives a raw `HttpErrorResponse` object where it expected a
typed response. The `error` callback path is never reached. The RxJS store
(`@ngneat/elf`) never sees the error either.

**Fix:**

```typescript
// Before (line 3 import): import { Observable, of } from 'rxjs';
import { Observable, throwError } from 'rxjs';

// Before (lines 25–32):
catchError((err: any) => {
    if (err instanceof HttpErrorResponse) {
        // if (err.status === 404) {
        //     this.presentAlert(err.status.toString(), err.name, err.message);
        // }
    }
    return of(err);
})

// After:
catchError((err: any) => {
    if (err instanceof HttpErrorResponse) {
        console.error(`[HTTP ${err.status}] ${err.url}`, err.message);
        if (err.status === 0) {
            // Network-level failure (offline, CORS, DNS)
            console.error('[HTTP] Network error — no response received');
        }
    }
    return throwError(() => err);
})
```

---

### Issue 2 — Dead `presentAlert` method left commented out

**File:** `src/app/common/providers/http.interceptor.service.ts` (lines 37–47)

**Problem:**
The entire `presentAlert` implementation is commented out. The `AlertController`
dependency is still injected in the constructor but never used, adding dead weight.
Leaving commented-out code in production source is a code smell and creates confusion
about intended behaviour.

**Fix:**
Two options — choose one during implementation:

Option A (restore alert on specific status codes):

```typescript
// Uncomment and activate presentAlert, call it from catchError for 4xx/5xx
async presentAlert(header: string, subtitle: string, message: string): Promise<void> {
    const alert = await this.alertController.create({
        header,
        subHeader: subtitle,
        message,
        buttons: ['OK']
    });
    await alert.present();
}
```

Then call inside `catchError`:

```typescript
if (err instanceof HttpErrorResponse && err.status >= 400) {
    this.presentAlert(err.status.toString(), err.name, err.message);
}
```

Option B (remove alert entirely):
Remove the commented-out `presentAlert` method and remove `AlertController` from the
constructor and module providers. Handle user-facing messages inside each service instead.

The preferred approach for this issue is **Option B** — see Issue 4 and Issue 5 for
service-level error handling. Centralised alert dialogs in an interceptor do not allow
services to contextualise the failure message.

---

### Issue 3 — `NewsService.searchNews` has no `error` handler on subscribe

**File:** `src/app/news/services/news.service.ts` (lines 48–66)

**Problem:**
`subscribe(result => { ... })` has no second argument (error callback). Once the
interceptor is fixed and errors propagate, this subscription will produce an unhandled
error, crashing the observable chain without updating the store's `loaded` flag. The UI
will be stuck in a loading state indefinitely.

**Fix:**

```typescript
// Before (lines 48–66):
this.http.get<any>(...).subscribe(result => {
    if (result.status === 200) { ... } else { ... throw Error(...) }
});

// After:
this.http.get<any>(...).subscribe({
    next: result => {
        if (result.status === 200) {
            newsStore.update(state => ({ ...state, loaded: true, payload: result.payload }));
        } else {
            log.warn(() => `Unexpected status ${result.status} from news API`);
            newsStore.update(state => ({ ...state, loaded: true, payload: null }));
        }
    },
    error: (err: HttpErrorResponse) => {
        log.error(() => `Failed to load news: ${err.message}`);
        newsStore.update(state => ({ ...state, loaded: true, payload: null }));
    }
});
```

Also remove the `throw Error(...)` inside the `next` handler — throwing inside a
subscribe callback produces an uncaught error and is an anti-pattern. Use `log.error`
or update the store instead.

---

### Issue 4 — `QuotesService.refreshAllQuotes` has no `error` handler on subscribe

**File:** `src/app/inspirational-quotes/services/quote.service.ts` (lines 33–45)

**Problem:**
`subscribe(quote => { ... })` has no error callback. After the interceptor fix, a failed
quotes call will go unhandled. The store `loaded` flag is set to `false` in `update`
before the call but never set back to `true` on failure — causing the loading indicator
to never clear.

**Fix:**

```typescript
// Before (lines 33–45):
this.http.get<{ text: string, author: string }>(...).subscribe(quote => {
    if (quote?.text) {
        quotesStore.update(state => ({ ...state, loaded: true, text: quote.text, author: quote.author }));
    }
});

// After:
this.http.get<{ text: string, author: string }>(...).subscribe({
    next: quote => {
        if (quote?.text) {
            quotesStore.update(state => ({ ...state, loaded: true, text: quote.text, author: quote.author }));
        } else {
            quotesStore.update(state => ({ ...state, loaded: true, text: null, author: null }));
        }
    },
    error: (err: HttpErrorResponse) => {
        console.error(`[QuotesService] Failed to load quote: ${err.message}`);
        quotesStore.update(state => ({ ...state, loaded: true, text: null, author: null }));
    }
});
```

---

### Issue 5 — `StatsService.setStatsForContinents` already has an error handler — verify it reaches the store

**File:** `src/app/stats/service/stats.service.ts` (lines 90–101)

**Problem:**
`StatsService` already uses the two-argument `subscribe(next, error)` pattern, which is
deprecated in RxJS 7+ in favour of the observer object form. More importantly, once the
interceptor is fixed, the error path at line 96–99 should work correctly — but it should
be verified that `statsQuery.setError(...)` is wired to a visible UI state (not just
stored silently in the query).

**Fix:**
Migrate to the observer object pattern for consistency and forward-compatibility:

```typescript
// Before (lines 90–101):
this.getCovidContinentStats().subscribe(
    value => { ... },
    error => { log.error(...); this.statsQuery.setError(...); this.statsQuery.setLoaded(true); }
);

// After:
this.getCovidContinentStats().subscribe({
    next: value => {
        const continentResults = this.sortByContinent(value);
        this.statsQuery.setResult(continentResults);
        this.statsQuery.setLoaded(true);
    },
    error: (err: HttpErrorResponse) => {
        log.error(() => `Failed to get stats for continents: ${err.message}`);
        this.statsQuery.setError('Failed to get stats for continents');
        this.statsQuery.setLoaded(true);
    }
});
```

Verify that the component consuming `statsQuery.selectError()` renders a visible error
message to the user.

---

### Issue 6 — No unit tests for `AppHttpInterceptor` error path

**File:** `src/app/common/providers/http.interceptor.service.spec.ts` (does not exist)

**Problem:**
There is no spec file for the interceptor. The error-swallowing defect was therefore
undetected by the test suite. Tests must be added to prevent regression.

**Fix:**
Create `src/app/common/providers/http.interceptor.service.spec.ts` covering:

- A successful HTTP response passes through unmodified.
- An `HttpErrorResponse` is re-thrown (subscriber `error` callback fires, not `next`).
- `console.error` is called with status and URL on error.
- A `status === 0` (network error) is also re-thrown and logged.
