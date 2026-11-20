# Tasks: Issue #81 — Update Copilot Instructions and README

## Documentation Audit

- [ ] Re-read `src/app/app.ts` and confirm envalid validation block is commented out
- [ ] Re-read `src/app/server.ts` and confirm all APPSETTING_* env-vars actually referenced
- [ ] Re-read `src/app/restRoutes.ts` and confirm all five route prefixes (/stats /vaccine /news /quotes /activity-generator)
- [ ] Re-read `src/app/routes/stats/statsRoutes.ts` and confirm routes: /health /all /country /historical /continents
- [ ] Re-read `src/app/routes/vaccine/vaccineRoutes.ts` and confirm route: /vaccines
- [ ] Re-read `src/app/routes/news/newsRoutes.ts` and confirm route: /search with query params keyword, language, page
- [ ] Re-read `src/app/routes/quotes/quoteRoutes.ts` and confirm route: /inspirational-quotes; confirm api.quotable.io as upstream; confirm node-schedule daily refresh
- [ ] Re-read `src/app/routes/activityGenerator/activityGeneratorRoutes.ts` and confirm route: /generate with query params participants, type; note bug on line 29 (req.query.language used instead of req.query.type)
- [ ] Re-read `src/app/resource-response-handling/resourceResponseHandler.ts` and confirm DUBUG typo on lines 6 and 13
- [ ] Re-read `src/app/config/loggerConfig.ts` and confirm Log4TSProvider usage and getLogger export

## Create .github/copilot-instructions.md

- [ ] Create directory `.github/` if it does not exist
- [ ] Create `.github/copilot-instructions.md` with:
  - [ ] Project purpose section
  - [ ] Tech stack section (Node ^24, TypeScript 5.6.3, Express ^4.21.2, envalid, node-schedule, typescript-logging)
  - [ ] Source tree section mapping all files under src/app/
  - [ ] Environment variables table covering all six APPSETTING_* variables with Required/Default/Description columns
  - [ ] NOTE about DUBUG typo in resourceResponseHandler.ts (do not introduce DEBUG variable)
  - [ ] Route reference table covering all nine endpoints with method, path, and description
  - [ ] Known bugs section: activityGeneratorRoutes req.query.language bug; DUBUG typo; envalid commented out
  - [ ] Coding conventions section: getLogger usage, ResourceHandler envelope, raw https module, CORS pattern

## Update README.md

- [ ] Fix "Activity Generatort" typo -> "Activity Generator" in integrations section
- [ ] Replace sparse integrations list with a proper Third-party Integrations section (disease.sh, newsapi.org, api.quotable.io, boredapi.com) — each with a link
- [ ] Add Table of Contents (Tech Stack, Architecture, API Reference, Third-party Integrations, Run)
- [ ] Add Tech Stack section
- [ ] Add Architecture section with source tree overview
- [ ] Add API Reference table covering all nine routes
- [ ] Expand .env section to document all six APPSETTING_* variables in a table with Required/Default/Description
- [ ] Keep `npm run start:dev` as the dev-start command (matches package.json scripts)

## Review

- [ ] Verify `.github/copilot-instructions.md` contains no references to non-existent files or fabricated routes
- [ ] Verify README.md route table matches restRoutes.ts mount paths exactly
- [ ] Verify env-var table in both files lists the same set of variables
- [ ] Verify DUBUG note is present in copilot-instructions.md Known Bugs section
- [ ] Verify activityGeneratorRoutes bug (req.query.language) is noted in Known Bugs section
- [ ] Confirm no markdown rendering errors (tables, code blocks)
