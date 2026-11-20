# Tasks: Phase 1 — Visual Quick Wins

## Global styles (`src/global.scss`)

- [ ] Add spacing scale (`--spacing-sm/med/lg` + `.spacing-*` utility classes) to `src/global.scss`.
- [ ] Add `.chart-canvas` class (`border: 1px solid var(--color-chart-border, #d3d3d3)`) to `src/global.scss`.
- [ ] Add `.news-card-image` and `.news-card-image--placeholder` styles to `src/global.scss`.
- [ ] Add `.prevention-image-grid`, `.prevention-image`, and `.prevention-image figcaption` styles to `src/global.scss`.

## Stat card inline style (`src/app/stats/components/stat-detail-card/stat-detail-card.component.html`)

- [ ] Remove `style="color: white"` from the `ion-card-title` element (line 3). Keep the existing `[ngClass]` map.

## Global stats canvas border (`src/app/stats/components/global-stats/global-stats.component.html`)

- [ ] Replace `style="border:1px solid #d3d3d3;"` on the `<canvas>` with `class="chart-canvas"`.

## Spacing via `<br>` → spacing classes (6 pages)

- [ ] `src/app/stats/pages/stats.page.html` — replace `<br><br>` block separators with `.spacing-md`.
- [ ] `src/app/news/pages/news/news.page.html` — replace `<br><br>` block separators and margin `<br>`s with `.spacing-sm`/`.spacing-md`.
- [ ] `src/app/virus/pages/prevention/prevention.page.html` — replace `<br><br>` separators between prose block and button, and between button and card, with `.spacing-md`.
- [ ] `src/app/virus/pages/vaccine/vaccine.page.html` — replace `<br><br>` after header with `.spacing-md`.
- [ ] `src/app/donation/pages/cause/cause.page.html` — replace `<br><br>` / `<br><br><br><br>` sequences with `.spacing-md` on preceding blocks.
- [ ] `src/app/activity-generator/components/generator/generator.component.html` — replace `<br><br><br><br>` before the first activity card with `.spacing-lg`.

## News card images (`src/app/news/components/news-card/news-card.component.html`)

- [ ] Add `class="news-card-image"` and `loading="lazy"` `decodings="async"` to the dynamic `<img>`.
- [ ] Add `class="news-card-image news-card-image--placeholder"` and `alt=""` to the fallback `<img>`.

## Prevention page image grid (`src/app/virus/pages/prevention/prevention.page.html`)

- [ ] Replace each card's `block-center` image stack with an `ion-grid` / `ion-row` / `ion-col` responsive grid.
- [ ] Wrap each image in a `<figure>` with a `<figcaption>` and a meaningful `alt` text.
- [ ] Add `loading="lazy"` to every prevention image.
- [ ] Rewrite generic `alt` values ("WHO safe greetings image 1", etc.) to descriptive text.

## Donation card invalid HTML (`src/app/donation/pages/cause/cause.page.html`)

- [ ] Move the first card's `<img ion-card-image>` out of the `<p>` and make it a direct child of `ion-card`.
- [ ] Move the second card's `<img ion-card-image>` out of the `<p>` and make it a direct child of `ion-card`.

## Social share image (`src/index.html` + asset)

- [ ] Create `src/assets/images/social-share.png` as a placeholder branded 1200×630 card (based on the existing favicon, with a note that it should be replaced with the real social card).
- [ ] Update `og:image` (line 35) to `#{SITE_URL}#/assets/images/social-share.png`.
- [ ] Update `twitter:image` (line 49) to `#{SITE_URL}#/assets/images/social-share.png`.
- [ ] Update JSON-LD `screenshot` (line 110) to `#{SITE_URL}#/assets/images/social-share.png`.

## Verification

- [ ] `grep -rn "style=\"color: white\"" src/` returns no hits.
- [ ] `grep -rn 'style="border:1px solid #d3d3d3;"' src/` returns no hits.
- [ ] `npm run lint` passes.
- [ ] `ng build --configuration=production` succeeds.
- [ ] `grep -rn "social-share.png" src/index.html` shows the new asset path in all three locations.
- [ ] Visual smoke-check on news, prevention, and donation pages confirms the intended improvements.
