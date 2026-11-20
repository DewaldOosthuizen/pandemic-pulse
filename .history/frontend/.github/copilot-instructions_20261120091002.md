# GitHub Copilot Instructions — Pandemic Pulse

## Project Overview

Pandemic Pulse is a front-end web/mobile application that provides up-to-date COVID-19 statistics, news, vaccine information, and activity ideas. It is built with **Angular 21** and **Ionic 8**, deployable as a Progressive Web App (PWA) and as an Android native app via **Capacitor 7**.

- **Live backend**: `https://covid19-hub-backend.vercel.app`
- **Deployment**: Azure Static Web Apps (see `.github/workflows/`)
- **Repository**: `DewaldOosthuizen/covid19-hub-ionic`

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Angular 21 + Ionic 8 |
| Language | TypeScript 5.9 |
| State management | @ngneat/elf 2 (entities, requests, devtools) |
| HTTP | Angular HttpClient + custom AppHttpService |
| Styling | SCSS with Ionic variables + Angular Material 21 |
| Charts | Chart.js 4 |
| Mobile | Capacitor 7 (Android) |
| Logging | typescript-logging + typescript-logging-log4ts-style |
| SEO | Custom SEOService (meta tags, Open Graph, JSON-LD) |
| CI/CD | GitHub Actions → Azure Static Web Apps |
| Testing | Karma + Jasmine (headless Chrome) |
| Linting | ESLint + @angular-eslint |
| Export | xlsx-js-style, file-saver |

---

## Project Structure

```
src/
  app/
    activity-generator/   # Bored API activity suggestions — Elf store, service, page
    common/
      components/         # Shared components (data-export)
      interfaces/         # Shared interfaces
      pipes/              # Custom pipes (customDate1, customDate2, customDateTime,
                          #   customCurrency, prettyJson, renderHtml, trueFalseToYesNo, ynToYesNo)
      providers/          # AppHttpService, AppHttpInterceptor, GoogleAnalyticsService
      services/           # SEOService
    donation/             # Donation tabs (cause page, developer/PayPal page)
    inspirational-quotes/ # Quotes feature — Elf store, service, component
    news/                 # News feed — search, cards, Elf store, service
    settings/             # Theme toggle, local-storage service
    stats/                # COVID stats — global, country, continent, charts
    tabs/                 # Root tab bar (Stats | News | The Virus | Activities)
    virus/                # Virus info tabs — About, Prevention, Vaccine
  assets/
    images/WHO/           # WHO prevention images
    styles/               # Global SCSS, theme, base partials
    sitemap.xml           # Auto-generated
    robots.txt
  config/
    generate-sitemap.js   # Node script for sitemap generation
    loggerConfig.ts       # typescript-logging configuration
  environments/
    environment.ts        # LOCAL — backend: http://localhost:8080
    environment.prod.ts   # PROD  — backend: https://covid19-hub-backend.vercel.app
    environment.dev.ts    # DEV build config
docs/
  SEO_IMPLEMENTATION.md   # SEO feature guide
graphify-out/             # Knowledge graph output (generated — do not edit)
openspec/                 # Spec-driven change management
  changes/                # Pending changesets
  changes/archive/        # Completed changesets
```

---

## Routing

Routes use **hash strategy** (`useHash: true`). The root loads `TabsPageModule`. Key lazy-loaded routes:

| Path | Module |
|---|---|
| `/` | TabsPageModule |
| `/tabs/stats` | StatsPageModule (default redirect for unknown paths) |
| `/developer` | DeveloperPageModule |
| `/cause` | CausePageModule |
| `/donation-tabs` | DonationTabsPageModule |
| `/the-virus` | VirusTabsPageModule |
| `/settings` | SettingsPageModule |
| `/about` | AboutPageModule |
| `/prevention` | PreventionPageModule |
| `/vaccine` | VaccinePageModule |
| `/activities` | ActivityGeneratorModule |

---

## State Management — @ngneat/elf

Every feature module uses the same Elf store pattern:

```
feature/
  model/    feature.model.ts      — store + initial state
  state/    feature.state.ts      — state interface
  store/    feature.store.ts      — store factory
  query/    feature.query.ts      — selectors (selectResult, selectLoaded, setResult, setLoaded, setError)
  services/ feature.service.ts    — HTTP calls + store writes
```

Do NOT use NgRx or Akita. Always follow the Elf store pattern above.

---

## HTTP Layer

- All services inject `AppHttpService` for shared `defaultGetOptions` (headers + cache-busting `ts` param).
- Backend calls follow the response envelope: `{ status: number, message: string, payload: T }`.
- Use `response.status === 200 ? response.payload : fallback` pattern in `.pipe(map(...))`.
- The `AppHttpInterceptor` is registered globally in `AppModule`.

---

## Logging

Use `getLogger(filename)` from `src/config/loggerConfig.ts`. Never use `console.log` directly in services or components.

```typescript
import { getLogger } from '../../../config/loggerConfig';
const log = getLogger('my-service.ts');
log.info(() => 'message');
log.error(() => 'error', error);
```

---

## Environments & Configuration

Config is exported as `AppConfig` (not `environment`). Always import from the environment path:

```typescript
import { AppConfig } from '../../../environments/environment';
```

Use `AppConfig.serviceBasePaths.backend` for all backend base URLs.

---

## Custom Pipes

All pipes live in `src/app/common/pipes/` and are exported via `PipeModule`. Import `PipeModule` into any feature module that needs them. Do NOT declare individual pipes in feature modules.

---

## SEO

The `SEOService` (`src/app/common/services/seo.service.ts`) manages meta tags, Open Graph, Twitter Cards, canonical URLs, and JSON-LD structured data. Inject and call it in page components `ngOnInit` with the predefined config for that route.

---

## Testing Conventions

- Framework: **Karma + Jasmine**.
- Spec files live next to their source file: `*.component.spec.ts`, `*.page.spec.ts`, `*.service.spec.ts`.
- Run tests: `npm test` (requires Chrome/headless Chrome).
- Stub all Angular Material and Ionic modules in unit tests using `NO_ERRORS_SCHEMA` or explicit mocks.
- Do not use `async/await` in Jasmine tests — use `fakeAsync` + `tick`.

---

## Code Style

- No `var` — use `const`/`let`.
- All services are `@Injectable({ providedIn: 'root' })` unless scoped to a module.
- Template files use `.html`, style files use `.scss` (never inline styles in `.ts`).
- Component selectors follow `app-feature-name` convention.
- File naming: `kebab-case.type.ts` (e.g. `stats.service.ts`, `stats.page.ts`).
- All class members declared as `private readonly` unless mutation is needed.
- Avoid `any` type — use proper TypeScript interfaces from the `interfaces/` or `model/` directories.

---

## Build & Run

```bash
# Development server (default port 4203)
npm run start

# Development server with proxy to local backend
npm run start:devProxy

# Production build
npm run build

# Run unit tests
npm test

# Lint
npm run lint

# Generate sitemap
npm run generate-sitemap

# Android build (requires Android Studio + SDK)
npm run create:android
npm run build:android
npm run start:android
```

---

## Docker

A `Dockerfile` and `docker-compose.yml` are included for containerised deployment. The app is served via an Express server (`server.js`).

---

## Change Management

This project uses **openspec** for spec-driven change management. Before implementing a significant change:

1. Create a changeset under `openspec/changes/<change-name>/` with `.openspec.yaml`, `proposal.md`, and `tasks.md`.
2. Get the proposal reviewed and approved.
3. Implement following the approved proposal exactly.
4. Archive the changeset to `openspec/changes/archive/` after completion.

See `openspec/` for examples of completed and pending changesets.

<!-- graph-tools-start -->

## Code Exploration and Token Efficiency

If `.codegraph/` exists, use CodeGraph tools FIRST for symbol lookup,
context gathering, and call tracing before opening any source files.

```bash
codegraph context "<task description>" -p .
codegraph query "<ClassName or function>" -p .
codegraph affected <changed-files> -p .   # find affected tests
codegraph sync .                          # after any code changes
```

If `.understand-anything/knowledge-graph.json` exists, use it for architecture
questions (layers, relationships, guided tour) — launch the dashboard with:

```bash
cd ~/.understand-anything-plugin/packages/dashboard
GRAPH_DIR=$(pwd) npx vite --host 127.0.0.1
```

If `graphify-out/` exists, prefer `graphify query` over reading raw source
for file-level dependency and relationship questions.

```bash
graphify query "<question>"
graphify path "<A>" "<B>"
graphify update .   # after modifying code
```

Fall back to grep/file reading only when these tools return insufficient results.

<!-- graph-tools-end -->
