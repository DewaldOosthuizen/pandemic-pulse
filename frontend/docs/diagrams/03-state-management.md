# 03 — ELF State Management Layering

Each reactive data domain (Stats, News) follows the same three-layer pattern.

```mermaid
graph LR
    subgraph Component["Component Layer"]
        C1["StatsPage\nContinentGraphsComponent"]
        C2["NewsPage\nNewsSearchComponent\nNewsCardComponent"]
    end

    subgraph ServiceLayer["Service Layer"]
        SS["StatsService\n─────────────\ninit()\ngetAllCovidStats()\ngetAllCovidStatsPerCountry()\nsetStatsForContinents()\ngetChartData()"]
        NS["NewsService\n─────────────\nsearchNews()\npageNews()\nnews$"]
    end

    subgraph QueryLayer["Query Layer"]
        SQ["StatsQuery\n─────────────\nresult$\nloaded$\nerror$\nsetResult()\nsetLoaded()"]
        NQ["NewsQuery\n─────────────\npayload$\ncountry$\nkeywords$\nloaded$\nsetPayload()"]
    end

    subgraph StoreLayer["Store Layer (ELF createStore)"]
        ST["StatsStore\n{ loaded, result }"]
        NT["NewsStore\n{ loaded, payload,\n  country, keywords }"]
    end

    subgraph HTTP["HTTP / Backend API"]
        API["/stats/country\n/stats/all\n/stats/continents\n/news/search"]
    end

    C1 -- "inject + subscribe" --> SS
    C2 -- "inject + subscribe" --> NS
    SS -- "reads/writes via" --> SQ
    NS -- "reads/writes via" --> NQ
    SQ -- "wraps" --> ST
    NQ -- "wraps" --> NT
    SS -- "HttpClient.get()" --> API
    NS -- "HttpClient.get()" --> API
    API -- "ApiResponse<T>" --> SS
    API -- "ApiResponse<T>" --> NS
```

### Key Design Rules

- Components never write to the store directly. They call service methods only.
- Services never expose raw store references. Observables flow through the query
  layer exclusively.
- `StatsService.init()` must be called by the first component that needs continent
  data. It is guarded internally against duplicate loads via `selectLoaded()`.
- `NewsService.searchNews()` is `void` — it writes results to the store
  asynchronously. Callers observe `NewsQuery.payload$` for results.
