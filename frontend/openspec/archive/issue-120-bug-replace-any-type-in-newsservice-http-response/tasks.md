# Tasks: Issue #120

## Verification — NewsService HTTP Typing

- [ ] Confirm `src/app/news/services/news.service.ts` line 52 uses `http.get<ApiResponse<NewsPayload>>()` with no `any` type on the HTTP call.
- [ ] Confirm the subscribe handler accesses only `result.status` (number) and `result.payload` (NewsPayload | undefined) — no dynamic property access or type assertions.
- [ ] Run `ng build` (or `tsc --noEmit`) and confirm zero type errors related to the news HTTP response contract.

## Interface Completeness — NewsPayload

- [ ] Cross-reference `NewsPayload` fields (`status`, `total_hits`, `page`, `total_pages`, `page_size`, `articles`) against the actual `/news/search` backend response body.
- [ ] If `status: string` inside `NewsPayload` does not correspond to a real nested field in the payload body, remove it from the interface.
- [ ] Confirm field names are snake_case or camelCase as the backend actually returns them (not assumed).

## Interface Completeness — Article

- [ ] Change `source.id: string` to `source.id: string | null` in `src/app/news/interfaces/articlePayload.ts` if the backend can return `null` for that field.
- [ ] Verify all other `Article` fields (`author`, `title`, `description`, `url`, `urlToImage`, `publishedAt`, `content`) allow `null` or `undefined` where the backend may omit them.

## Interface Completeness — ApiResponse

- [ ] Confirm `message: string` in `src/app/common/interfaces/api-response.interface.ts` is always populated by the backend. If not, change to `message?: string`.
- [ ] Confirm `error?: boolean` is accurate — verify the backend sends this field and its semantics.

## Scan — No Remaining `any`-Typed HTTP Calls

- [ ] Run `grep -rn 'http\.get<any>\|http\.post<any>\|http\.put<any>\|http\.delete<any>' src/app/news/` and confirm zero matches.
- [ ] Run the same grep across the full `src/app/` directory to ensure no other service has regressed to untyped HTTP calls.

## Closure

- [ ] Close GitHub Issue #120 once all acceptance criteria above are confirmed satisfied.
