# Rate Limiting Strategy

Two layers of rate limiting protect the application from abuse.

```mermaid
flowchart TD
    Req["Inbound Request"]

    Global["Global Limiter\n30 req / IP / 60s\nApplied to ALL routes\n(express-rate-limit, standard headers)"]

    NewsCheck{"Route is\n/news/search?"}

    NewsLimiter["News Search Limiter\n5 req / IP / 60s\nApplied ONLY to /news/search\n(additional, stricter limit)"]

    Pass["Request proceeds\nto route handler"]

    Block429G["429 Too Many Requests\n(global limit)"]
    Block429N["429 Too Many Requests\n(news limit)\nCustom JSON message"]

    Req --> Global
    Global -->|"limit exceeded"| Block429G
    Global -->|"within limit"| NewsCheck
    NewsCheck -->|Yes| NewsLimiter
    NewsCheck -->|No| Pass
    NewsLimiter -->|"limit exceeded"| Block429N
    NewsLimiter -->|"within limit"| Pass
```

## Limit Summary

| Layer | Route Scope | Window | Max Requests |
|---|---|---|---|
| Global limiter | All routes | 60 seconds | 30 per IP |
| News search limiter | /news/search only | 60 seconds | 5 per IP |
