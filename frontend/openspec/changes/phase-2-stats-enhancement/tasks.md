# Tasks: Phase 2 — Stats Dashboard Visual Enhancement

## Issue 1 — Two remaining chart canvases use inline borders

- [ ] Remove `style="border:1px solid #d3d3d3;"` from
      `src/app/stats/components/country-stats/country-stats.component.html:170`;
      add `class="chart-canvas"`.
- [ ] Remove `style="border:1px solid #d3d3d3;"` from
      `src/app/stats/components/continent-graphs/continent-graphs.component.html:7`;
      add `class="chart-canvas"`.
- [ ] Verify `grep -rn 'style="border:1px solid #d3d3d3;"' src/` returns no hits.
- [ ] Verify `grep -rn 'class="chart-canvas"' src/app/stats/` shows all three canvases.

## Issue 2 — Country stats table: sticky header + row hover

- [ ] Append sticky-header + row-hover CSS to
      `src/app/stats/components/country-stats/country-stats.component.scss`
      (`.mat-header-row` sticky, `th.mat-header-cell` tinted, `tr.mat-row:hover` tinted,
      `tr.detail-row:hover` tinted).
- [ ] Keep existing `table { font-size: 30pt; font-weight: 800; }` and other existing rules;
      only append new rules.
- [ ] Visual check: header sticks on vertical scroll, header tinted, rows hover-tinted.

## Issue 3 — Page-level loading state on stats page

- [ ] Add `@if (loading)` block to the top of `<ion-content>` in
      `src/app/stats/pages/stats.page.html` showing a centred `ion-spinner name="crescent"
      color="primary"`.
- [ ] Add `IonSpinner` to `StatsPage.imports` if not already present.
- [ ] Keep existing child-component loading spinners (not redundant — they cover per-child fetches).
- [ ] Visual check: page-level spinner visible on first navigation while children fetch.

## Issue 4 — Empty states on stats components

- [ ] Add empty-state `ion-card` with `ion-icon name="information-circle"` to
      `src/app/stats/components/global-stats/global-stats.component.html`
      (replace `@if (allResults)` with `@if (allResults) { ... } @else { empty state }`).
- [ ] Add empty-state `ion-card` with `ion-icon name="information-circle"` to
      `src/app/stats/components/country-stats/country-stats.component.html`
      (replace `[hidden]` guard with `@if (!loading && hasData) { table } @else if (!loading) {
      empty state }`).
- [ ] Add `IonIcon` to `GlobalStatsComponent.imports` if not present.
- [ ] Add `IonIcon`, `IonCard`, `IonCardContent` to `CountryStatsComponent.imports` if not present.
- [ ] Add `.empty-state-card` shared styles to `src/global.scss`
      (icon 2.5rem, margin-bottom spacing-sm, paragraph medium colour centred).
- [ ] Visual check: empty data shows empty-state card; present data hides it.

## Issue 5 — Donation cause page invalid HTML (Phase 1 gap)

- [ ] Move first donation card's `<img ion-card-image>` out of the wrapping `<p>` so it is a
      direct child of `<ion-card>` in `src/app/donation/pages/cause/cause.page.html:26-31`.
- [ ] Move second donation card's `<img ion-card-image>` out of the wrapping `<p>` so it is a
      direct child of `<ion-card>` in `src/app/donation/pages/cause/cause.page.html:56-61`.
- [ ] Keep the rest of each card identical; only the image wrapper changes.
- [ ] Verify `grep -rn '<img ion-card-image' src/app/donation/` shows img as direct child of
      `ion-card`.
- [ ] Visual check: donation cards render image in the Ionic card image slot.

## Issue 6 — Typo in Phase 1 openspec proposal.md

- [ ] Replace `</facture>` with `</figure>` on line 189 of
      `openspec/changes/phase-1-visual-quick-wins/proposal.md`.
- [ ] Verify `grep -rn '</facture>' openspec/` returns no hits.
- [ ] Verify `grep -rn '</figure>' openspec/changes/phase-1-visual-quick-wins/proposal.md` shows
      the corrected tag.

## Verification (all issues)

- [ ] `npm run lint` passes.
- [ ] `npm run build --configuration=production` succeeds.
- [ ] `grep -rn 'style="border:1px solid #d3d3d3;"' src/` returns no hits.
- [ ] `grep -rn 'class="chart-canvas"' src/app/stats/` shows all three canvases.
- [ ] Stats page shows page-level spinner on first load.
- [ ] Global stats and country stats components show empty-state card on empty data.
- [ ] Country stats table header sticky + rows hover-tinted.
- [ ] Donation cause page `<img ion-card-image>` is direct child of `ion-card`.
- [ ] `grep -rn '</facture>' openspec/` returns no hits.
- [ ] No changes to `src/assets/styles/theme/_theme.scss` or
      `src/assets/styles/components/_material-table.scss`.
- [ ] Visual smoke-check passes.
