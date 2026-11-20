# covid19-hub-backend — Diagrams Index

All architecture and flow diagrams for the project. Each file contains one or more Mermaid diagrams renderable in GitHub, GitLab, VS Code (Markdown Preview Mermaid Support), or any Mermaid-compatible viewer.

| File | Diagram(s) | Purpose |
|---|---|---|
| 01-system-architecture.md | graph TD | Full system — components, shared utilities, upstream APIs |
| 02-middleware-pipeline.md | flowchart TD | Express middleware stack order for every request |
| 03-api-route-map.md | graph LR | All HTTP endpoints with query parameters at a glance |
| 04-stats-route-flow.md | sequenceDiagram | /stats/* flows including validation and error paths |
| 05-news-route-flow.md | sequenceDiagram | /news/search flow with dual rate limiter and API key isolation |
| 06-quote-route-flow.md | sequenceDiagram + stateDiagram | /quotes flow and in-memory quote cache state machine |
| 07-activity-route-flow.md | sequenceDiagram | /activity-generator/generate flow with param validation |
| 08-error-handling.md | flowchart TD + graph LR | Error propagation strategy and HTTP status code reference |
| 09-data-models.md | classDiagram | All TypeScript interfaces and their relationships |
| 10-rate-limiting.md | flowchart TD | Dual rate-limiting layers and limit configuration summary |
