## Overview

`NewsService.searchNews()` previously used `http.get<any>()` for the `/news/search` HTTP call,
bypassing TypeScript's compile-time type safety for the news API response contract. The fix
replaces the `any` type with `HttpClient.get<ApiResponse<NewsPayload>>()`, consistent with the
pattern already used by `StatsService` and `VaccineService`. The core change is already in place
at line 52 of `news.service.ts`. This spec covers verification of interface completeness — ensuring
`NewsPayload`, `Article`, and `ApiResponse<T>` fully and accurately model the backend contract, and
confirming no other files in `src/app/news/` introduce untyped HTTP responses.

## Issues

### Issue 1

**File:** `src/app/news/services/news.service.ts`
**Problem:** `searchNews()` used `http.get<any>()`, providing no compile-time guarantee that
`result.status` and `result.payload` conform to the shared `ApiResponse<T>` contract. Fields
accessed in the subscribe handler were unchecked by the compiler.
**Fix:** Replace `http.get<any>()` with `http.get<ApiResponse<NewsPayload>>()` (already applied
at line 52). Verify no regressions exist and the handler correctly accesses `result.status`
(number) and `result.payload` (NewsPayload | undefined).

### Issue 2

**File:** `src/app/news/interfaces/newsPayload.ts`
**Problem:** `NewsPayload` declares a `status: string` field that duplicates/shadows the outer
`ApiResponse.status: number` field. The backend response wraps everything under `ApiResponse<T>`,
so `NewsPayload` (the `payload` property) should not include a top-level `status` unless the
backend actually returns a nested status inside the payload object. If it does not, this field
is spurious and may cause confusion or silent misuse.
**Fix:** Verify against the actual `/news/search` backend response shape. If `status` is not
a real field in the payload body, remove it from `NewsPayload`. Ensure `total_hits`, `page`,
`total_pages`, `page_size`, and `articles` match the real response field names exactly
(confirm snake_case vs camelCase as returned by the backend).

### Issue 3

**File:** `src/app/news/interfaces/articlePayload.ts`
**Problem:** `Article.source` is typed as `{ id: string; name: string }`. The `id` field from
news APIs is frequently `null` for sources without a registered ID. Typing it as `string` will
cause a runtime/type mismatch if the backend returns `null`.
**Fix:** Change `source.id` to `string | null` to accurately reflect the real backend contract
and prevent downstream null-dereference bugs in templates or components.

### Issue 4

**File:** `src/app/common/interfaces/api-response.interface.ts`
**Problem:** `ApiResponse<T>` defines `payload?: T` (optional). In `news.service.ts` the handler
accesses `result.payload` with a nullish coalescing fallback (`?? null`), which is correct.
However, `message` is defined as `string` (required) but may not always be populated by the
backend. This needs confirmation against the actual contract.
**Fix:** Verify that `message` is always present in the backend response. If not, change to
`message?: string`. No change needed to the news-specific code — this is a shared contract
accuracy concern.
