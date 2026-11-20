# Tasks: Issue #107

## VaccineService — Error Handling

- [ ] Inject `HttpErrorResponse` type into the `getVaccines()` error callback (currently untyped `error` param)
- [ ] Import `getLogger` from `../../../config/loggerConfig` and declare `const log` at module level in `vaccine.service.ts`
- [ ] Replace `throw error` in `VaccineService.getVaccines()` error callback with `log.error(() => ...)` call
- [ ] Verify `VaccineQuery.setError()` is called with a descriptive message (already present — confirm no regression)

## QuoteService — Logger Alignment

- [ ] Import `getLogger` from `../../../config/loggerConfig` in `quote.service.ts`
- [ ] Declare `const log = getLogger('quote.service.ts')` at module level
- [ ] Replace `console.error(...)` in `refreshAllQuotes()` error callback with `log.error(() => ...)`
- [ ] Remove the `[QuotesService]` prefix from the log string (it is redundant once the logger name is set)

## AppHttpInterceptor — Dead Code Removal

- [ ] Remove the empty `tap` block (lines 17–22) from `AppHttpInterceptor.intercept()` in `http.interceptor.service.ts`
- [ ] Confirm the `tap` import in `http.interceptor.service.ts` is removed if no longer referenced after the block is deleted
- [ ] Verify the `catchError` branch and `throwError` re-throw remain intact and unaffected

## NewsService — Dead Import Cleanup

- [ ] Delete the commented-out `AppHttpService` import line from `news.service.ts` (line 6)
- [ ] Retain the existing inline comment explaining the subscribe-with-error-callback intent (lines 48–51)

## Testing

- [ ] Add a unit test for `VaccineService.getVaccines()` error path: mock `HttpClient` to return an error, assert `vaccineQuery.setError()` is called and no exception escapes
- [ ] Add a unit test for `QuoteService.refreshAllQuotes()` error path: mock `HttpClient` to return an error, assert the quotes store `loaded` is set to `true` and `text`/`author` remain `null`
- [ ] Add a unit test for `AppHttpInterceptor`: confirm the error callback logs and re-throws the error, confirm the success path no longer contains a dead branch

## Code Review Checklist

- [ ] No new `console.error` / `console.warn` calls introduced — all logging goes through `getLogger`
- [ ] No `throw` statements remain in subscribe error callbacks after this change
- [ ] All modified files compile without TypeScript errors (`ng build --configuration production`)
- [ ] Existing passing tests remain green after changes
