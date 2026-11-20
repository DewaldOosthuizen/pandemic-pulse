# Data Models

Type definitions and relationships for all key interfaces used across the application.

```mermaid
classDiagram
    class ApiResponse~T~ {
        +number status
        +string message
        +T payload
        +boolean error
    }

    class NewsArticle {
        +string|null source_id
        +string source_name
        +string|null author
        +string title
        +string|null description
        +string url
        +string publishedAt
        +string|null content
    }

    class NewsApiResponse {
        +string status
        +number totalResults
        +NewsArticle[] articles
    }

    class VaccineResponse {
        +string source
        +string totalCandidates
        +VaccinePhase[] phases
        +Record~string,unknown~[] data
    }

    class VaccinePhase {
        +string phase
        +string candidates
    }

    class ActivityResponse {
        +string activity
        +string type
        +number participants
        +number price
        +string key
    }

    class QuoteEntry {
        +string text
        +string author
    }

    class HttpResponse~T~ {
        +number statusCode
        +T body
    }

    ApiResponse~T~ --> NewsApiResponse : payload
    ApiResponse~T~ --> VaccineResponse : payload
    ApiResponse~T~ --> ActivityResponse : payload
    ApiResponse~T~ --> QuoteEntry : payload
    NewsApiResponse "1" --> "0..*" NewsArticle : articles
    VaccineResponse "1" --> "0..*" VaccinePhase : phases
    HttpResponse~T~ --> NewsApiResponse : body
    HttpResponse~T~ --> VaccineResponse : body
    HttpResponse~T~ --> ActivityResponse : body
```
