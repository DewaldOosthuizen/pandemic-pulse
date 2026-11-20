# Tasks: Issue #108

## Dockerfile

- [ ] On line 52 of `Dockerfile`, replace `node:24-bullseye-slim` with `node:24-bookworm-slim` in the `run-env` stage

## Verification

- [ ] Run `docker build -t covid19-hub-backend:bookworm .` and confirm it completes without errors
- [ ] Start the container and confirm `GET /stats/health` returns `{ "status": "up" }`
- [ ] Run a vulnerability scan (Trivy or `docker scout cves`) against the new image and confirm no Debian 11 CVEs are reported

## CI/CD

- [ ] Push the change and confirm the GitHub Actions CI pipeline (`node.js.yml` and `master_covid19-hub-backend.yml`) passes and deploys successfully to Azure App Service
