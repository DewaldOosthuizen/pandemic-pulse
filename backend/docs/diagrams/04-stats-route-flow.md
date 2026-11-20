# Stats Route Flow

Detailed request flow for all `/stats/*` endpoints.

```mermaid
sequenceDiagram
    participant C as Client
    participant S as statsRoutes.ts
    participant V as inputValidation.ts
    participant H as httpClient.ts
    participant D as disease.sh API
    participant R as ResourceHandler

    Note over C,R: GET /stats/health
    C->>S: GET /stats/health
    S->>R: returnSuccess("Application is up and running", {status:"up"})
    R-->>C: 200 { status:200, message, payload }

    Note over C,R: GET /stats/all
    C->>S: GET /stats/all
    S->>H: getJson("/v3/covid-19/all?allowNull=false")
    H->>D: HTTPS GET
    alt success
        D-->>H: 200 JSON
        H-->>S: { statusCode, body }
        S->>R: returnSuccess(body)
        R-->>C: 200 ApiResponse<GlobalStats>
    else timeout
        H-->>S: Error("Upstream timeout")
        S->>R: returnError(err, 504)
        R-->>C: 504 { error:true }
    else other failure
        H-->>S: Error
        S->>R: returnError(err, 502)
        R-->>C: 502 { error:true }
    end

    Note over C,R: GET /stats/historical?country=ZA&days=30
    C->>S: GET /stats/historical?country=ZA&days=30
    S->>V: validateCountry(query.country)
    S->>V: validateDays(query.days)
    alt invalid params
        V-->>S: throws ValidationError
        S->>R: returnError(e.message, 400)
        R-->>C: 400 { error:true }
    else valid
        S->>H: getJson("/v3/covid-19/historical/ZA?lastdays=30")
        H->>D: HTTPS GET
        D-->>H: 200 JSON
        H-->>S: { statusCode, body }
        S->>R: returnSuccess(body)
        R-->>C: 200 ApiResponse<HistoricalStats>
    end
```
