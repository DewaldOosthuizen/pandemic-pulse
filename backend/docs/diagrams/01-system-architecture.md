# System Architecture

High-level view of the covid19-hub-backend and its upstream dependencies.

```mermaid
graph TD
    Client["Client (Angular / Browser)"]

    subgraph covid19-hub-backend ["covid19-hub-backend (Express / Node.js)"]
        App["app.ts\n(Entry Point / env validation)"]
        Server["Server class\n(Express app, middleware, routes)"]
        Router["restRoutes.ts\n(Root Router)"]

        subgraph Routes
            StatsR["/stats\nstatsRoutes.ts"]
            VaccineR["/vaccine\nvaccineRoutes.ts"]
            NewsR["/news\nnewsRoutes.ts"]
            QuoteR["/quotes\nquoteRoutes.ts"]
            ActivityR["/activity-generator\nactivityGeneratorRoutes.ts"]
        end

        subgraph Shared
            HttpClient["httpClient.ts\ngetJson()"]
            ResHandler["ResourceHandler\nreturnSuccess / returnError"]
            InputVal["inputValidation.ts\nvalidate*()"]
            ErrorUtil["errorUtils.ts\nupstreamStatus()"]
            ApiResp["ApiResponse<T>\n(response envelope)"]
        end

        Scheduler["node-schedule\nDaily Quote Refresh (00:00)"]
    end

    subgraph Upstream APIs
        DiseaseShAPI["disease.sh\nCOVID-19 Stats & Vaccine"]
        NewsAPI["newsapi.org\nNews Articles"]
        ZenQuotes["zenquotes.io\nInspirational Quotes"]
        BoredAPI["bored-but-wired.onrender.com\nActivity Generator"]
    end

    Client -->|"HTTP GET"| Router
    App --> Server
    Server --> Router
    Router --> StatsR
    Router --> VaccineR
    Router --> NewsR
    Router --> QuoteR
    Router --> ActivityR

    StatsR --> HttpClient
    VaccineR --> HttpClient
    NewsR --> HttpClient
    QuoteR --> HttpClient
    ActivityR --> HttpClient

    StatsR --> ResHandler
    VaccineR --> ResHandler
    NewsR --> ResHandler
    QuoteR --> ResHandler
    ActivityR --> ResHandler

    StatsR --> InputVal
    NewsR --> InputVal
    ActivityR --> InputVal

    StatsR --> ErrorUtil
    VaccineR --> ErrorUtil
    NewsR --> ErrorUtil
    ActivityR --> ErrorUtil

    ResHandler --> ApiResp
    Scheduler --> QuoteR

    HttpClient -->|"HTTPS GET"| DiseaseShAPI
    HttpClient -->|"HTTPS GET"| NewsAPI
    HttpClient -->|"HTTPS GET"| ZenQuotes
    HttpClient -->|"HTTPS GET"| BoredAPI
```
