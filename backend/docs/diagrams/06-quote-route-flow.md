# Quote Route Flow & Scheduler

The `/quotes/inspirational-quotes` endpoint uses an in-memory quote cache populated lazily on first request and refreshed daily via `node-schedule`.

```mermaid
sequenceDiagram
    participant Sched as node-schedule\n(daily @ 00:00)
    participant C as Client
    participant Q as quoteRoutes.ts
    participant H as httpClient.ts
    participant Z as zenquotes.io
    participant R as ResourceHandler

    Note over Sched,Z: Server startup — scheduler is registered
    Sched-->>Q: (fires daily) fetchAndCacheQuotes()

    Note over C,R: GET /quotes/inspirational-quotes
    C->>Q: GET /quotes/inspirational-quotes

    alt quoteList empty OR no selectedQuote
        Q->>H: getJson("https://zenquotes.io/api/quotes")
        H->>Z: HTTPS GET
        alt success
            Z-->>H: 200 [{ q, a, h }, ...]
            H-->>Q: { statusCode, body }
            Q->>Q: map body → quoteList\n[{ text, author }]
            Q->>Q: setQuote()\npick random index
        else upstream failure
            H-->>Q: Error
            Q->>R: returnError("Failed to retrieve quote", 502)
            R-->>C: 502 { error:true }
        end
    end

    Q-->>C: 200 { text, author }

    Note over Sched,Z: Daily refresh cycle
    Sched->>Q: fetchAndCacheQuotes()
    Q->>H: getJson(zenquotes.io)
    H->>Z: HTTPS GET
    Z-->>H: 200 JSON
    H-->>Q: body
    Q->>Q: rebuild quoteList\nsetQuote() → new random quote
```

## Quote Cache State Machine

```mermaid
stateDiagram-v2
    [*] --> Empty : server start

    Empty --> Fetching : first GET request\nor daily scheduler tick

    Fetching --> Cached : zenquotes.io responds\nwith valid array
    Fetching --> Empty : upstream error\n(error returned to caller)

    Cached --> Selecting : setQuote() called
    Selecting --> Cached : selectedQuote updated\n(random index)

    Cached --> Fetching : daily scheduler tick\n(00:00 every day)
```
