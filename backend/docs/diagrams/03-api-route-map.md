# API Route Map

Complete map of all exposed HTTP endpoints and their query parameters.

```mermaid
graph LR
    Root["/"]

    Root --> Stats["/stats"]
    Root --> Vaccine["/vaccine"]
    Root --> News["/news"]
    Root --> Quotes["/quotes"]
    Root --> Activity["/activity-generator"]

    Stats --> SHealth["GET /stats/health\n→ { status: 'up' }"]
    Stats --> SAll["GET /stats/all\n→ global COVID-19 totals"]
    Stats --> SCountry["GET /stats/country\n→ all countries (sorted)"]
    Stats --> SHistorical["GET /stats/historical\n?country=string (required)\n?days=1-3650 (required)\n→ timeline by country"]
    Stats --> SContinents["GET /stats/continents\n→ stats per continent"]

    Vaccine --> VVaccines["GET /vaccine/vaccines\n→ vaccine candidates & phases"]

    News --> NSearch["GET /news/search\n?keyword=string (optional)\n?language=ISO-code (optional)\n?page=number (optional, default 1)\n→ paginated articles (25/page)\nRate limit: 5 req/IP/60s"]

    Quotes --> QInspire["GET /quotes/inspirational-quotes\n→ { text, author }\n(in-memory cache, refreshed daily)"]

    Activity --> AGenerate["GET /activity-generator/generate\n?participants=1-8 (required)\n?type=education|recreational|social|\n       diy|charity|cooking|\n       relaxation|music|busywork (optional)\n→ activity suggestion"]
```
