# Proposal: Issue #107 — Add `catchError` to all HTTP service methods

## Overview

Several HTTP service methods in the application do not handle errors consistently, leading to silent UI failures or unhandled Observable errors. `StatsService` already uses `appHttp.handleError()` in its Observable-returning methods, but `VaccineService.getVaccines()` re-throws errors after handling them, `QuoteService.refreshAllQuotes()` uses a bare `console.error` instead of the project logger, and `AppHttpInterceptor` contains an empty `tap` success branch that adds no value. This proposal standardises error handling across all affected services by aligning them with the established `AppHttpService.handleError<T>()` pattern already present in the codebase.

## Issues

### Issue 1

**File:** `src/app/virus/services/vaccine.service.ts`
**Problem:** `getVaccines()` catches the error in the `subscribe` error callback but then re-throws it (`throw error`) at line 44. This causes an uncaught exception to propagate out of the subscriber and can crash the component subscriber chain, defeating the purpose of handling the error.
**Fix:** Remove the `throw error` statement from the error callback. The method already updates the query store with an error state, so propagating the exception further serves no purpose. If a log entry is desired, inject the project logger and call `log.error()` before the re-throw is removed.

Before (lines 41–45):
```typescript
error: error => {
  this.vaccineQuery.setLoaded(true);
  this.vaccineQuery.setError('Failed to get vaccine details');
  throw error;
}
```

After:
```typescript
error: (err: HttpErrorResponse) => {
  log.error(() => `getVaccines failed: ${err.message}`);
  this.vaccineQuery.setLoaded(true);
  this.vaccineQuery.setError('Failed to get vaccine details');
}
```

### Issue 2

**File:** `src/app/inspirational-quotes/services/quote.service.ts`
**Problem:** `refreshAllQuotes()` handles the error callback at line 54 using `console.error()` directly, bypassing the structured project logger (`getLogger`). This is inconsistent with every other service in the codebase that uses `log.error()`.
**Fix:** Import `getLogger` from `../../../config/loggerConfig`, create a module-level `const log` instance, and replace `console.error(...)` with `log.error(() => ...)`.

Before (lines 1–2, 54–55):
```typescript
// No logger import
// ...
error: (err: HttpErrorResponse) => {
  console.error(`[QuotesService] Failed to load quote: ${err.message}`);
```

After:
```typescript
import { getLogger } from '../../../config/loggerConfig';
const log = getLogger('quote.service.ts');
// ...
error: (err: HttpErrorResponse) => {
  log.error(() => `refreshAllQuotes failed: ${err.message}`);
```

### Issue 3

**File:** `src/app/common/providers/http.interceptor.service.ts`
**Problem:** The `tap` operator at lines 17–22 handles `HttpResponse` events but the success branch (lines 19–21) is completely empty — `if (evt.body && evt.body.success) { }`. This dead branch adds cognitive noise with no functional benefit and was likely left over from an earlier implementation.
**Fix:** Remove the empty `if` block. If success-path logging is desired in future, it should be added with a meaningful implementation. The outer `tap` callback itself can either be removed entirely (since there is no body) or consolidated.

Before (lines 16–23):
```typescript
return next.handle(req).pipe(
    tap(evt => {
        if (evt instanceof HttpResponse) {
            if (evt.body && evt.body.success) {

            }
        }
    }),
```

After:
```typescript
return next.handle(req).pipe(
```
(Remove the `tap` block entirely, retaining only the existing `catchError`.)

### Issue 4

**File:** `src/app/news/services/news.service.ts`
**Problem:** `AppHttpService` is imported but commented out (line 6). The service currently does not use `appHttp.handleError()` because `searchNews()` is a void store-update method (not returning an Observable). The error is already handled correctly in the subscribe error callback. However, `AppHttpService` should either be removed from the import list entirely, or the comment explaining the intentional pattern should be kept and the dead import removed.
**Fix:** Remove the commented-out `AppHttpService` import (line 6) to eliminate dead code. The existing inline comment explaining the subscribe-with-error-callback pattern (lines 48–51) is correct and should be retained as-is.

Before (line 6):
```typescript
// import { AppHttpService } from '../../common/providers/app-http.service';
```

After:
```typescript
// (line removed entirely)
```
