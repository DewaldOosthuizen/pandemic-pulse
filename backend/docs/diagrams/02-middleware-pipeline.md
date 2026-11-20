# Middleware & Request Pipeline

Shows how every inbound HTTP request passes through the Express middleware stack before reaching a route handler.

```mermaid
flowchart TD
    Req["Inbound HTTP Request"]

    MW1["express.json()\nParse JSON body"]
    MW2["express.urlencoded()\nParse URL-encoded body"]
    MW3["globalLimiter\n30 req / IP / 60s\n(all routes)"]
    CORS{"APPSETTING_ENABLE_CORS\n=== 'true'?"}
    CORSMw["cors(corsOptions)\nOrigin allowlist\nPreflight OPTIONS handler"]
    RequestLog["Request Logger\nlog.info(req.originalUrl)"]

    RouteMatch{"Route match?"}
    Handler["Route Handler"]

    GlobalErrHandler["Global Error Handler\n(4-arg Express middleware)\n→ 500 JSON envelope"]

    Res["HTTP Response\nApiResponse<T>"]

    Req --> MW1
    MW1 --> MW2
    MW2 --> MW3
    MW3 --> CORS
    CORS -->|Yes| CORSMw
    CORS -->|No| RequestLog
    CORSMw --> RequestLog
    RequestLog --> RouteMatch
    RouteMatch -->|Matched| Handler
    RouteMatch -->|No match| GlobalErrHandler
    Handler -->|Success| Res
    Handler -->|Unhandled throw| GlobalErrHandler
    GlobalErrHandler --> Res
```
