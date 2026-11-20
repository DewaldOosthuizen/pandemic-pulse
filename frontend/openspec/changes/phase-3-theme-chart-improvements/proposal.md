# Phase 3 — Chart Theme Awareness + Accessibility + Polish

## Overview

Phase 1 removed cheapest visual smells; Phase 2 tightened the stats dashboard. Phase 3 picks up the remaining items:

1. Chart.js axis + grid colours not theme-aware.
2. News card image `alt` text wrong.
3. Vaccine cards need a visual anchor.
4. Remaining inline `style=` attrs → CSS classes.
5. Developer page QR images unconstrained + long alt.
6. Country-stats empty-state structure (review only).

Each fix is small and independently revertable. No new palette, no chart upgrade.

## Issues

### Issue 1 — Chart.js axis + grid not theme-aware

**Files:** `src/app/stats/service/stats-chart.service.ts`, `src/global.scss`.

**Problem:** `AppComponent.applyTheme()` calls `setGlobalGraphFontColor()` which sets `Chart.defaults.color/borderColor` — chart text is theme-aware. But axis + grid lines render from Chart.js defaults regardless of `data-theme`. In dark mode, line/bar/radar charts show light-mode grid over dark background.

**Fix:**
1. Add `--color-chart-axis` + `--color-chart-grid` vars to `:root` in `global.scss`.
2. Add `[data-theme="dark"]` overrides.
3. Add private helper in `StatsChartService` reading vars off `document.body` via `getComputedStyle`.
4. Use helper in `drawLineBarRadarGraph` for axis ticks/grid + title colour.
5. Use helper in `drawPieGraph` for title colour only.
6. Keep `setGlobalGraphFontColor` untouched.

### Issue 2 — News card image alt text

**File:** `src/app/news/components/news-card/news-card.component.html`.

**Fix:** Change `alt="{{newsArticle.content}}"` → `alt=""`. Placeholder keeps `alt=""`.

### Issue 3 — Vaccine card visual anchor

**Files:** `vaccine-card.component.html`, `vaccine-card.component.scss`.

**Fix:** Add `<ion-icon name="medkit" class="vaccine-card-icon"></ion-icon>` in header before title; add primary-coloured left edge (`::before`) + `.vaccine-card-icon` styles.

### Issue 4 — Remaining inline presentational styles → CSS classes

**Files:** `global.scss`, `stat-detail-card.component.html`, `country-stats.component.html`, `continent-stats.component.html`, `continent-stats.component.scss`, `chart-select-type-1.html`, `chart-select-type-2.html`.

**Fix:** Add shared classes (`.stat-detail-card-title`, `.stat-detail-card-subtitle`, `.stat-checkmark-icon`, `.chart-selector-padding`) to `global.scss`; replace inline styles with class attrs; add `.continent-checkmark-green` to continent-stats SCSS.

### Issue 5 — Developer page QR images

**Files:** `developer.page.html`, `developer.page.scss`.

**Fix:** Replace `width="250" height="250"` with `class="donation-qr"` on each QR img; remove `border="0"`; shorten each alt to "X donation QR code — scan to donate". Add `.donation-qr` styles.

### Issue 6 — Country-stats empty-state structure

**File:** `country-stats.component.html`.

**Decision:** Current `@if (!loading && hasData) { table } @else if (!loading) { empty state }` is acceptable. Mark as accepted as-is; no rewrite.

## Verification

1. `npm run lint` passes.
2. `npm run build --configuration=production` succeeds.
3. Dark mode charts: axis/grid theme-aware.
4. News cards: `alt=""`.
5. Vaccine cards: primary accent + medkit icon.
6. No inline `font-size`/`padding-top`/`border="0"`/`width="250"` on affected elements.
7. Visual smoke-check passes.

## Related

- Phase 1: `openspec/changes/phase-1-visual-quick-wins/proposal.md`
- Phase 2: `openspec/changes/phase-2-stats-enhancement/proposal.md`
- Outstanding recommendations #1-#5.
