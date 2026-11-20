# Phase 2 — Stats Dashboard Visual Enhancement

## Overview

Phase 1 cleaned up low-risk code smells. Phase 2 takes the stats dashboard — the app's primary
visual feature — and gives it a coherent visual treatment that stays Ionic-native and introduces no
new colour palette.

The dashboard currently has these user-visible gaps:

1. Two chart canvases still use a hardcoded inline gray border instead of the theme-aware
   `.chart-canvas` class introduced in Phase 1.
2. The country stats table has no sticky header visual treatment beyond Angular Material's
   `sticky: true` flag, and rows have no hover state.
3. The stats page shell is empty while continent/country components load — there is no page-level
   loading indicator even though `StatsPage` already computes a combined `loading` getter.
4. When data is empty and loading is done, several stats components show blank space with no
   user-facing empty-state message.
5. The donation cause page has the same invalid HTML that Phase 1 Issue 6 was meant to fix —
   `<img ion-card-image>` wrapped inside `<p>` instead of being a direct child of `ion-card`.
6. The Phase 1 openspec proposal.md has a typo (`</facture>` instead of `</figure>`).

This phase fixes all six. Each fix is small and independently revertable.

## Issues

### Issue 1 — Two remaining chart canvases use inline borders

**Files:**
- `src/app/stats/components/country-stats/country-stats.component.html` (line 170)
- `src/app/stats/components/continent-graphs/continent-graphs.component.html` (line 7)

**Problem:** These canvases still carry `style="border:1px solid #d3d3d3;"` — the same hardcoded
gray that Phase 1 already migrated off the global-stats canvas. The Phase 1 `.chart-canvas` class
and the `--color-chart-border` CSS variable already exist in `src/global.scss` and are ready to
use. The two remaining canvases are not using them.

**Fix:**
1. Remove the inline `style` attribute from both canvases.
2. Add `class="chart-canvas"` to both canvases.
3. For the country-stats canvas, keep the existing `width="1000" height="600"` attributes — they
   are static chart dimensions and not part of this issue.
4. For the continent-graphs canvas, no other attributes need to change.

**Verification:**
- `grep -rn 'style="border:1px solid #d3d3d3;"' src/` returns no hits.
- `grep -rn 'class="chart-canvas"' src/app/stats/` shows the class on all three canvases
  (global-stats from Phase 1, country-stats and continent-graphs from this phase).
- `npm run lint` passes.
- `npm run build --configuration=production` succeeds.

### Issue 2 — Country stats table: sticky header and row hover

**File:** `src/app/stats/components/country-stats/country-stats.component.html` (the `<table
mat-table>` block) and `src/app/stats/components/country-stats/country-stats.component.scss`.

**Problem:** The country stats table uses Angular Material's `mat-table` with `sticky: true` on
the header row, but the component's own SCSS (`country-stats.component.scss`) does not add any
sticky-header styling or row hover state. The table looks like a raw Material table dropped into
the Ionic app: header is not visually distinct from body rows, and there is no row hover to help
the user track a row across the table.

The app already has Material table styling infrastructure at
`src/assets/styles/components/_material-table.scss` and Material theme rules at
`src/assets/styles/theme/_theme.scss`. This issue does **not** touch those files — it adds scoped
CSS overrides in `country-stats.component.scss` only.

**Fix:** Add scoped CSS to `country-stats.component.scss`:

```scss
// Sticky header treatment
.mat-header-row {
  position: sticky;
  top: 0;
  z-index: 2;
  background-color: var(--ion-color-light);
}

th.mat-header-cell {
  background-color: var(--ion-color-light);
  color: var(--ion-color-text);
  font-weight: 600;
  border-bottom: 2px solid var(--ion-color-medium);
}

// Row hover state
tr.mat-row {
  &:hover {
    background-color: var(--ion-color-light-tint);
    cursor: pointer;
  }
}

// Ensure expanded detail row does not break hover
tr.detail-row {
  &:hover {
    background-color: var(--ion-color-light-tint);
  }
}
```

Keep the existing `table { font-size: 30pt; font-weight: 800; }` and other existing rules.
Only append the new rules; do not touch existing ones.

**Verification:**
- Table header is sticky when scrolling vertically within the table container.
- Header is visually distinct from body rows (background tint + border).
- Body rows show a hover state on mouse-over.
- Lint and build pass.

### Issue 3 — Page-level loading state on the stats page

**File:** `src/app/stats/pages/stats.page.html`.

**Problem:** The stats page has three child components (`app-inspirational-quote`,
`app-global-stats`, `app-continent-stats`, `app-country-stats`) each with their own loading
spinner. But the page shell itself has no loading indicator: while the children are fetching, the
page shows a mostly-empty shell with spinners only where children have already rendered their own
loading UI. `StatsPage` already has a `get loading(): boolean` getter that ORs
`loadingContinentStats` and `loadingCountryStats`, but the template never uses it.

**Fix:** Add a page-level `@if (loading)` block at the top of `<ion-content>`:

```html
<ion-content fullscreen>
  @if (loading) {
    <div class="block-center">
      <ion-spinner name="crescent" color="primary" class="spinner--center"></ion-spinner>
    </div>
  }
  <div class="block-center">
    ...
  </div>
</ion-content>
```

Keep the existing child component loading spinners — they are not redundant because they render
while their own data is loading, even after the page-level loading state has cleared. The page-level
spinner covers the initial load window before any child has rendered.

Add `IonSpinner` to the `StatsPage.imports` array if it is not already there. (Check `stats.page.ts`
first — Phase 1 may already have added it.)

**Verification:**
- On first navigation to the stats tab, a centred page-level spinner is visible while the children
  fetch.
- After loading completes, the spinner is replaced by the normal page content.
- Child component spinners still render during their own fetch windows.
- Lint and build pass.

### Issue 4 — Empty states on stats components

**Files:**
- `src/app/stats/components/global-stats/global-stats.component.html`
- `src/app/stats/components/country-stats/country-stats.component.html`

**Problem:**
- `global-stats.component.html` gates the stat card grid on `@if (allResults)` with no fallback:
  when `allResults` is falsy and `loading` is done, the user sees blank space.
- `country-stats.component.html` hides the table with `[hidden]="loading || !getDataSource ||
  getDataSource.data.length === 0"` but shows nothing in its place.

**Fix:** Add an empty-state card to each component. Use the same shape: an `ion-card` with an
`ion-icon name="information-circle"` and a short text line.

For `global-stats.component.html`, add the empty state inside the `@if (allResults)` block's
`else`:

```html
@if (allResults) {
  ...existing card grid...
} @else {
  <div class="block-center">
    <ion-card class="empty-state-card">
      <ion-card-content>
        <div class="block-center">
          <ion-icon name="information-circle" color="medium"></ion-icon>
          <p>No global statistics available.</p>
        </div>
      </ion-card-content>
    </ion-card>
  </div>
}
```

For `country-stats.component.html`, add the empty state in the `[hidden]` block's opposing
condition. The cleanest approach is to replace the single `[hidden]` guard with an `@if`:

```html
@if (!loading && getDataSource && getDataSource.data.length > 0) {
  ...existing table + paginator...
} @else if (!loading) {
  <div class="block-center">
    <ion-card class="empty-state-card">
      <ion-card-content>
        <div class="block-center">
          <ion-icon name="information-circle" color="medium"></ion-icon>
          <p>No country statistics available.</p>
        </div>
      </ion-card-content>
    </ion-card>
  </div>
}
```

Add `IonIcon` to `GlobalStatsComponent.imports` and `CountryStatsComponent.imports` if not already
present. The `ion-card` and `ion-card-content` components also need to be importable in those
components — check whether they are already in the imports arrays.

Add a small shared style for `.empty-state-card` in `global.scss` so both components look the same:

```scss
.empty-state-card {
  ion-icon {
    font-size: 2.5rem;
    margin-bottom: var(--spacing-sm);
  }
  p {
    margin: 0;
    color: var(--ion-color-medium);
    font-size: 0.95rem;
    text-align: center;
  }
}
```

**Verification:**
- When global stats data is empty and loading is done, the global stats component shows an
  empty-state card, not blank space.
- When country stats data is empty and loading is done, the country stats component shows an
  empty-state card, not blank space.
- When data is present, the empty states are hidden.
- Lint and build pass.

### Issue 5 — Donation cause page invalid HTML (Phase 1 gap)

**File:** `src/app/donation/pages/cause/cause.page.html` (lines 26–31 and 56–61).

**Problem:** Phase 1 Issue 6 was meant to fix invalid HTML in donation cards — `<img
ion-card-image>` wrapped inside a `<p>` instead of being a direct child of `ion-card`. The fix was
applied to the intended target in the Phase 1 review but was **not** applied to the cause page. Both
donation cards in `cause.page.html` still have the invalid structure:

```html
<ion-card>
  <ion-card-header>...</ion-card-header>
  <p>
    <img ion-card-image src="..." alt="...">
  </p>
  <ion-card-content>...</ion-card-content>
  ...
</ion-card>
```

`ion-card-image` is a valid direct child of `ion-card` in Ionic's card API. A replaced-element
`<img>` is not valid inside `<p>`; browsers auto-close the paragraph, which can produce unexpected
layout.

**Fix:** For each of the two cards, move the `<img ion-card-image>` up one level so it is a direct
child of `<ion-card>`, and drop the wrapping `<p>`:

```html
<!-- Before -->
<ion-card>
  <ion-card-header>...</ion-card-header>
  <p>
    <img ion-card-image src="..." alt="...">
  </p>
  ...

<!-- After -->
<ion-card>
  <ion-card-header>...</ion-card-header>
  <img ion-card-image src="..." alt="...">
  ...
```

Keep the rest of each card identical — only the image wrapper changes.

**Verification:**
- `grep -rn '<img ion-card-image' src/app/donation/` shows the `<img>` as a direct child of
  `<ion-card>`, not indented inside `<p>`.
- Visual check: donation cards render the card image in the Ionic card image slot, not as a
  paragraph child.
- Lint and build pass.

### Issue 6 — Typo in Phase 1 openspec proposal.md

**File:** `openspec/changes/phase-1-visual-quick-wins/proposal.md` (line 189).

**Problem:** The proposal.md shows `</facture>` instead of `</figure>` in the HTML example for
Issue 5. This is a documentation typo that misrepresents the actual template (the real
`prevention.page.html` uses correct `<figure>`/`</figure>` tags).

**Fix:** Replace `</facture>` with `</figure>` on line 189 of the Phase 1 proposal.md.

**Verification:**
- `grep -rn '</facture>' openspec/` returns no hits.
- `grep -rn '</figure>' openspec/changes/phase-1-visual-quick-wins/proposal.md` shows the corrected
  tag.

## Non-goals (explicitly out of scope)

- No new colour palette (still Ionic default palette).
- No dark-mode-specific overrides beyond what the CSS variables already enable.
- No restructuring the stats dashboard layout.
- No skeleton/empty-state component — reuse `IonSpinner` and a simple `ion-card` empty state.
- No vaccine card structural changes — Issue 5 is a CSS/treatment pass only.
- No chart presentation changes (area fill, threshold marker) — that would be a chart service/presenter
  change, not a CSS/template change, and is out of scope for this track.
- No Angular Material theme rebuild — only scoped CSS overrides on the existing table.
- No donating, news, prevention, or activity-generator template changes beyond Issue 5.

## Verification (all issues)

After the changeset is applied:

1. `npm run lint` passes.
2. `npm run build --configuration=production` succeeds and produces `dist/`.
3. `grep -rn 'style="border:1px solid #d3d3d3;"' src/` returns no hits.
4. `grep -rn 'class="chart-canvas"' src/app/stats/` shows the class on all three canvases.
5. Stats page shows a centred page-level spinner on first load.
6. Global stats and country stats components show an empty-state card when data is empty and loading
   is done.
7. Country stats table header is sticky and body rows have a hover state.
8. `grep -rn '<img ion-card-image' src/app/donation/` shows the img as a direct child of `ion-card`.
9. `grep -rn '</facture>' openspec/` returns no hits.
10. No changes to `src/assets/styles/theme/_theme.scss` or
    `src/assets/styles/components/_material-table.scss`.
11. Visual smoke-check: dashboard loads with a spinner, empty data shows friendly states, table has
    sticky header + hover, donation cards have valid HTML.

## Related

- Phase 1: `openspec/changes/phase-1-visual-quick-wins/proposal.md`
- Phase 1 spec Issues 3, 4, 6 (the Phase 2 issues 3, 4, 5 are the Phase 1 issues that were not
  fully completed).
- Issue: #208
