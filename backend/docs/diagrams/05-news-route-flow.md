# News Route Flow

Detailed request flow for `GET /news/search`.

The news route has its own tighter rate limiter (5 req/IP/60s) on top of the global 30 req/IP/60s limiter, and the API key is appended only at HTTP call time — never logged.

```mermaid
sequenceDiagram
    participant C as Client
    participant NL as newsSearchLimiter\n(5 req/IP/60s)
    participant N as newsRoutes.ts
    participant V as inputValidation.ts
    participant H as httpClient.ts
    participant NA as newsapi.org
    participant R as ResourceHandler

    C->>NL: GET /news/search?keyword=covid&language=en&page=2
    alt rate limit exceeded
        NL-->>C: 429 Too Many Requests
    else within limit
        NL->>N: forward request

        Note over N: Build safeUrl (no API key)
        N->>N: checkKeywords(safeUrl, "covid")\n→ /v2/everything?q=covid
        N->>V: validateLanguage("en")
        alt invalid language
            V-->>N: throws ValidationError
            N->>R: returnError(e.message, 400)
            R-->>C: 400 { error:true }
        else valid
            N->>N: checkLanguage(safeUrl, "en")\n→ ...&language=en
            N->>N: checkPage(safeUrl, "2")\n→ ...&page=2&pageSize=25
            Note over N: Append apiKey only for outbound call
            N->>H: getJson("https://newsapi.org/v2/everything?...&apiKey=***")
            H->>NA: HTTPS GET
            alt success with articles
                NA-->>H: 200 { status, totalResults, articles[] }
                H-->>N: { statusCode, body }
                N->>R: returnSuccess(body)
                R-->>C: 200 ApiResponse<NewsApiResponse>
            else no articles field
                N->>R: returnError("Failed to retrieve news", 500)
                R-->>C: 500 { error:true }
            else upstream error
                H-->>N: Error
                N->>R: returnError(err, 502/504)
                R-->>C: 502/504 { error:true }
            end
        end
    end
```
