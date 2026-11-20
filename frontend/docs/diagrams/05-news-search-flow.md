# 05 — News Search Flow

End-to-end flow from user input in `NewsSearchComponent` through the ELF store to
the rendered `NewsCardComponent` list.

```mermaid
sequenceDiagram
    participant User
    participant NSComp as NewsSearchComponent
    participant NPage as NewsPage
    participant NSvc as NewsService
    participant Store as NewsStore (ELF)
    participant NQuery as NewsQuery
    participant API as Backend /news/search

    User->>NSComp: Types keyword or selects country
    NSComp->>NSvc: searchNews(country, keyword, page=1)

    NSvc->>Store: update → { loaded:false, country, keywords, payload:null }
    NSvc->>API: GET /news/search?keyword=&country=&language=en&page=1&ts=<epoch>

    alt Success (status 200)
        API-->>NSvc: ApiResponse<NewsPayload> { status:200, payload }
        NSvc->>Store: update → { loaded:true, payload: NewsPayload }
    else Unexpected status (not 200)
        API-->>NSvc: ApiResponse { status: other }
        NSvc->>Store: update → { loaded:true, payload: null }
        Note over NSvc: log.warn("Unexpected status ...")
    else HTTP Error
        API--xNSvc: HttpErrorResponse
        NSvc->>Store: update → { loaded:true, payload: null }
        Note over NSvc: log.error("Failed to load news ...")
    end

    Store-->>NQuery: state$ emits new value
    NQuery-->>NPage: payload$, loaded$ observables update
    NPage->>NPage: Render NewsCardComponent list from payload.articles
    Note over NPage: Loading spinner shown while loaded === false

    User->>NSComp: Clicks "next page"
    NSComp->>NSvc: pageNews(page + 1)
    Note over NSvc: pageNews() reads current country+keywords from store,\nthen calls searchNews(country, keywords, page)
```
