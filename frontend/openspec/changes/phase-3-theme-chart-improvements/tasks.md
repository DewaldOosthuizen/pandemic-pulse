# Tasks: Phase 3 — Chart Theme Awareness + Accessibility + Polish

## Issue 1 — Chart.js axis + grid not theme-aware

- [ ] Add `--color-chart-axis` and `--color-chart-grid` CSS vars to `:root` in `src/global.scss`.
- [ ] Add `[data-theme="dark"]` overrides for `--color-chart-axis` and `--color-chart-grid` in `src/global.scss`.
- [ ] Add private helper in `StatsChartService` to read CSS vars off `document.body` via `getComputedStyle`.
- [ ] Use helper in `drawLineBarRadarGraph` for `scales.x.ticks.color`, `scales.y.ticks.color`, `scales.x.grid.color`, `scales.y.grid.color`, `plugins.title.color`.
- [ ] Use helper in `drawPieGraph` for `plugins.title.color`.
- [ ] Keep `setGlobalGraphFontColor` untouched.

## Issue 2 — News card image `alt` text

- [ ] Change `alt="{{newsArticle.content}}"` to `alt=""` in `news-card.component.html`.
- [ ] Keep placeholder image `alt=""` as-is.

## Issue 3 — Vaccine card visual anchor

- [ ] Add `<ion-icon name="medkit" class="vaccine-card-icon"></ion-icon>` inside `<ion-card-header>` before title in `vaccine-card.component.html`.
- [ ] Add header `::before` left edge + `.vaccine-card-icon` styles to `vaccine-card.component.scss`.

## Issue 4 — Remaining inline presentational styles → CSS classes

- [ ] Add `.stat-detail-card-title`, `.stat-detail-card-subtitle`, `.stat-checkmark-icon`, `.chart-selector-padding` to `src/global.scss`.
- [ ] Replace inline `style="font-size: 15pt"` / `12pt` in `stat-detail-card.component.html` with class attrs.
- [ ] Replace inline `style="font-size: 30pt"` in `country-stats.component.html` checkmark with class.
- [ ] Replace inline `style="font-size: 30pt; color:green"` in `continent-stats.component.html` with `stat-checkmark-icon continent-checkmark-green`.
- [ ] Add `.continent-checkmark-green { color: green; }` to `continent-stats.component.scss`.
- [ ] Replace `style="padding-top: 20px"` in both `chart-select-type-*.html` with `class="chart-selector-padding"`.

## Issue 5 — Developer page QR code images unconstrained + long alt

- [ ] Replace `width="250" height="250"` on each QR `<img>` with `class="donation-qr"` in `developer.page.html`.
- [ ] Remove `border="0"` from each QR `<img>`.
- [ ] Shorten each `alt` to concise "X donation QR code — scan to donate" form.
- [ ] Add `.donation-qr { width: 250px; height: 250px; display: block; margin: 0 auto; }` to `developer.page.scss`.

## Issue 6 — Country-stats empty-state structure consolidation

- [ ] Review: current `@if (!loading && hasData) { table } @else if (!loading) { empty state }` is acceptable.
- [ ] Mark as "accepted as-is"; no rewrite.

## Verification (all issues)

- [ ] `npm run lint` passes.
- [ ] `npm run build --configuration=production` succeeds.
- [ ] Dark mode charts render theme-aware axis/grid colours.
- [ ] News card images have `alt=""`.
- [ ] Vaccine cards show primary accent + medkit icon.
- [ ] No inline `font-size`/`padding-top`/`border="0"`/`width="250"` on affected elements.
- [ ] Visual smoke-check passes.
