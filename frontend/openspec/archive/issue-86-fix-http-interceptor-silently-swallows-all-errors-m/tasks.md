# Tasks: Fix HTTP Interceptor Silently Swallows All Errors

## Interceptor Core Fix

- [ ] In `src/app/common/providers/http.interceptor.service.ts`: replace `import { Observable, of } from 'rxjs'` with `import { Observable, throwError } from 'rxjs'`
- [ ] Replace `return of(err)` at line 31 with `return throwError(() => err)`
- [ ] Add `console.error(\`[HTTP ${err.status}] ${err.url}\`, err.message)` inside the `HttpErrorResponse` branch before re-throwing
- [ ] Add a nested check for `err.status === 0` and log a network-error message

## Dead Code Cleanup

- [ ] Decide whether to restore or permanently remove the `presentAlert` method (see proposal Issue 2 — Option B is preferred)
- [ ] If removing: delete the commented-out `presentAlert` block (lines 37–47)
- [ ] If removing: remove `AlertController` from the constructor signature
- [ ] If removing: remove `AlertController` from the `providers` / module registration where `AppHttpInterceptor` is declared
- [ ] Remove the commented-out 404 handler block inside `catchError` (lines 27–29) — replace with the active `console.error` call

## NewsService Error Handling

- [ ] In `src/app/news/services/news.service.ts`: refactor `subscribe(result => {...})` at line 51 to use the observer object form `subscribe({ next, error })`
- [ ] Add `error` handler that calls `log.error(...)` and updates the store with `loaded: true, payload: null`
- [ ] Remove the `throw Error(...)` inside the `next` handler at line 64 — replace with `log.error` or store update

## QuotesService Error Handling

- [ ] In `src/app/inspirational-quotes/services/quote.service.ts`: refactor `subscribe(quote => {...})` at line 36 to observer object form `subscribe({ next, error })`
- [ ] Add `error` handler that logs the failure and updates the store with `loaded: true, text: null, author: null`
- [ ] Add an `else` branch in the `next` handler to set `loaded: true` when `quote?.text` is falsy (prevents infinite loading state)

## StatsService Cleanup

- [ ] In `src/app/stats/service/stats.service.ts`: migrate the two-argument `subscribe(next, error)` at line 90 to observer object form `subscribe({ next, error })` for RxJS 7+ compatibility
- [ ] Verify that `statsQuery.selectError()` is consumed by a component and renders a visible UI error state — if not, add an error banner or toast in the stats component

## Unit Tests — Interceptor

- [ ] Create `src/app/common/providers/http.interceptor.service.spec.ts`
- [ ] Test: successful `HttpResponse` passes through the `next` handler unchanged
- [ ] Test: `HttpErrorResponse` causes the observable to error (subscriber `error` callback is called, not `next`)
- [ ] Test: `console.error` is called with the HTTP status and URL when an `HttpErrorResponse` is caught
- [ ] Test: `HttpErrorResponse` with `status === 0` (network error) is also re-thrown and logged
- [ ] Test: non-`HttpErrorResponse` errors are still re-thrown

## Unit Tests — Services

- [ ] In `src/app/news/services/news.service.ts` tests: add a test case where the HTTP call errors and assert the store ends with `loaded: true, payload: null`
- [ ] In `src/app/inspirational-quotes/services/quote.service.ts`: add or update spec to cover the error path, asserting `loaded: true` and `text: null`

## Regression Verification

- [ ] Run the full test suite (`npm test` or `ng test`) and confirm no previously-passing tests are broken
- [ ] Manually verify in the browser that a simulated 404 (e.g. via DevTools → Block Request URL) produces a `console.error` entry and does not leave the UI in a perpetual loading state
