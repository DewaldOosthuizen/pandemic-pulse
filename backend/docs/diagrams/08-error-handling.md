# Error Handling Strategy

Shows how errors propagate from upstream through the shared utilities to a consistent API response envelope.

```mermaid
flowchart TD
    Handler["Route Handler\nasync (req, res)"]

    subgraph InputGuard ["Input Validation Guard"]
        Validate["validate*() helpers\n(inputValidation.ts)"]
        VErr["ValidationError thrown"]
    end

    subgraph UpstreamCall ["Upstream HTTP Call"]
        GetJson["httpClient.getJson()"]
        Timeout["Error('Upstream timeout')"]
        ConnErr["Connection / parse Error"]
        OK["Resolved { statusCode, body }"]
    end

    subgraph StatusResolution ["Status Resolution"]
        UpstreamStatus["errorUtils.upstreamStatus(err)\ntimeout → 504\nother  → 502"]
    end

    subgraph ResponseBuilding ["ResourceHandler"]
        ReturnError["returnError(msg, err, status)\n→ ApiResponse<never>\n{ status, message, error:true }"]
        ReturnSuccess["returnSuccess(msg, payload)\n→ ApiResponse<T>\n{ status:200, message, payload }"]
    end

    GlobalErr["Express Global Error Handler\n(uncaught throws)\n→ 500 { error:true }"]

    Client["HTTP Response to Client"]

    Handler --> Validate
    Validate -->|invalid| VErr
    VErr -->|caught| ReturnError
    ReturnError -->|400| Client

    Handler --> GetJson
    GetJson --> Timeout
    GetJson --> ConnErr
    GetJson --> OK

    Timeout --> UpstreamStatus
    ConnErr --> UpstreamStatus
    UpstreamStatus --> ReturnError
    ReturnError -->|502/504| Client

    OK --> ReturnSuccess
    ReturnSuccess -->|200| Client

    Handler -->|unhandled throw| GlobalErr
    GlobalErr -->|500| Client
```

## HTTP Status Code Reference

```mermaid
graph LR
    C200["200 OK\nSuccessful response\n{ status:200, message, payload }"]
    C400["400 Bad Request\nFailed input validation\n{ status:400, message, error:true }"]
    C429["429 Too Many Requests\nRate limiter triggered\n(global or news-specific)"]
    C500["500 Internal Server Error\nUnhandled exception in handler\n{ status:500, message, error:true }"]
    C502["502 Bad Gateway\nUpstream returned error\n{ status:502, message, error:true }"]
    C504["504 Gateway Timeout\nUpstream request timed out\n{ status:504, message, error:true }"]
```
