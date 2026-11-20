# Tasks: Issue #101

## Security — Secret Exposure Prevention

- [ ] Create `.dockerignore` at the repository root with entries: `node_modules/`, `dist/`, `coverage/`, `.git/`, `.env`, `*.env`, `.history/`, `graphify-out/`, `.codegraph/`, `.understand-anything/`
- [ ] Verify that `docker build .` no longer includes `node_modules/` or any `.env` file in the build context (check via `docker build --no-cache` and inspect layer output)
- [ ] Verify that `docker history <image>` does not expose any secret values from `.env`

## Documentation — Dockerfile Clarity

- [ ] Add a comment above `COPY . /app` in `Dockerfile` (line 19) clarifying that `.dockerignore` governs what is included in the build context

## CI/CD — Pipeline Validation

- [ ] Confirm the GitHub Actions workflow `.github/workflows/master_covid19-hub-backend.yml` still builds and deploys successfully after `.dockerignore` is added
- [ ] Confirm `docker-compose up --build` still works correctly for local development

## Security — Runtime Secrets Hygiene (Advisory)

- [ ] Audit `Dockerfile` ARG declarations to ensure no secret values (e.g. `APPSETTING_NEWS_API_KEY`) are ever passed as Docker build ARGs — they must be injected as runtime environment variables via Azure App Service application settings only
