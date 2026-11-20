# Activity Generator Route Flow

Detailed request flow for `GET /activity-generator/generate`.

```mermaid
sequenceDiagram
    participant C as Client
    participant A as activityGeneratorRoutes.ts
    participant V as inputValidation.ts
    participant H as httpClient.ts
    participant B as bored-but-wired.onrender.com
    participant R as ResourceHandler

    C->>A: GET /activity-generator/generate\n?participants=2&type=social

    A->>V: validateParticipants("2")\n→ must be integer 1-8
    alt invalid participants
        V-->>A: throws ValidationError
        A->>R: returnError(e.message, 400)
        R-->>C: 400 { error:true }
    else valid
        A->>V: validateActivityType("social")\n→ must be in ACTIVITY_TYPE_ALLOWLIST
        alt invalid type
            V-->>A: throws ValidationError
            A->>R: returnError(e.message, 400)
            R-->>C: 400 { error:true }
        else valid
            A->>H: getJson("https://bored-but-wired.onrender.com\n/api/activity?participants=2&type=social")
            H->>B: HTTPS GET
            alt success
                B-->>H: 200 { activity, type, participants, price, key }
                H-->>A: { statusCode, body }
                A->>R: returnSuccess(body)
                R-->>C: 200 ApiResponse<ActivityResponse>
            else timeout
                H-->>A: Error("Upstream timeout")
                A->>R: returnError(err, 504)
                R-->>C: 504 { error:true }
            else other failure
                H-->>A: Error
                A->>R: returnError(err, 502)
                R-->>C: 502 { error:true }
            end
        end
    end
```
