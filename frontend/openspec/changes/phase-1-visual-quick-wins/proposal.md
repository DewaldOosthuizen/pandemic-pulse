# Phase 1 — Visual Quick Wins

## Overview

COVID-19 Hub is functionally complete but visually still Ionic defaults held together with
inline styles, `<br>` spacing, and a weak social share image. This changeset implements the
Phase 1 quick wins from issue [#207](https://github.com/DewaldOosthuizen/covid19-hub-ionic/issues/207):
remove the cheap, low-risk code smells that block or complicate the later phases. No new
colour palette, no design system, no theme decisions — just clean up the explicit smells
and add a tiny, reusable spacing scale.

## Issues

### Issue 1 — Inline `style="color: white"` on stat card title

**File:** `src/app/stats/components/stat-detail-card/stat-detail-card.component.html` (line 3)

**Problem:** The card title has a hardcoded `style="color: white"`. This is not theme-aware
and will read wrong in dark mode or on any card surface that is not the assumption behind it.
The same component already has an `[ngClass]` map for the description color; the title should
use the same system instead of an inline override.

**Fix:** Remove the inline style. The card title already carries the `content` class via the
`[ngClass]` map on line 4–14, so removing the inline style lets the existing color system apply.
No new class is needed for this issue — the card title keeps using `content content--color-*`
through the `[ngClass]` map, and the description/subtitle/title all share the same approach.

```html
<!-- Before -->
<ion-card-title style="color: white"
  [ngClass]="{ 'content content--color-danger-primary': descriptionColor === 'content--color-danger-primary', ... }">

<!-- After -->
<ion-card-title
  [ngClass]="{ 'content content--color-danger-primary': descriptionColor === 'content--color-danger-primary', ... }">
```

### Issue 2 — Inline `border` on the chart canvas

**File:** `src/app/stats/components/global-stats/global-stats.component.html` (line 11)

**Problem:** The chart canvas carries an inline `style="border:1px solid #d3d3d3;"` — a
hardcoded gray border that is not theme-aware and cannot be reused or adjusted per deployment.

**Fix:** Move the border into `src/global.scss` as a small utility class
(`.chart-canvas`) and apply the class to the canvas element. The class sets
`border: 1px solid var(--color-chart-border, #d3d3d3)` so the border color can be
repointed later without touching the template again.

```html
<!-- Before -->
<canvas #globalStatsCanvas id="globalStats" style="border:1px solid #d3d3d3;"></canvas>

<!-- After -->
<canvas #globalStatsCanvas id="globalStats" class="chart-canvas"></canvas>
```

### Issue 3 — Spacing built out of `<br>` sequences

**Problem:** Several pages push content apart with `<br><br>` (sometimes 3–4 in a row)
instead of a spacing system. This is fragile, does not scale with font-size, and is hard
to maintain. The pages affected are:

- `src/app/stats/pages/stats.page.html`
- `src/app/news/pages/news/news.page.html`
- `src/app/virus/pages/prevention/prevention.page.html`
- `src/app/virus/pages/vaccine/vaccine.page.html`
- `src/app/donation/pages/cause/cause.page.html`
- `src/app/activity-generator/components/generator/generator.component.html`

**Fix:** Add a minimal spacing scale to `src/global.scss`:

```scss
:root {
  --spacing-sm: 16px;
  --spacing-md: 24px;
  --spacing-lg: 40px;
}

.spacing-sm { margin-bottom: var(--spacing-sm); }
.spacing-md { margin-bottom: var(--spacing-md); }
.spacing-lg { margin-bottom: var(--spacing-lg); }
```

Then replace each `<br><br>` sequence on the named pages with the appropriate
`.spacing-*` class on the preceding block. Single `<br>` instances that separate two
blocks are also replaced with a `.spacing-sm`. Inline `<br>` inside paragraph text (e.g.
inside `ion-card-content` prose) is left alone where it is genuinely inline punctuation
spacing, not block separation.

### Issue 4 — News card images unconstrained

**File:** `src/app/news/components/news-card/news-card.component.html` (lines 7–16)

**Problem:** News card images arrive at arbitrary dimensions from the news API, with no
`aspect-ratio`, no `object-fit`, no `loading` attribute, and no consistent shape. The
fallback image (`image-not-found.png`) is unstyled and visually jars next to real images.

**Fix:**

- Add a CSS class `.news-card-image` to the card image containers.
- Constrain with `aspect-ratio: 16 / 9`, `object-fit: cover`, `width: 100%`, and
  `border-radius` matching the card.
- Add `loading="lazy"` and `decoding="async"` to the dynamic image.
- Style the fallback image so it is a muted grayscale placeholder rather than a raw PNG.

```html
<!-- Before -->
@if (newsArticle?.urlToImage) {
  <img
    src="{{newsArticle.urlToImage}}"
    alt="{{newsArticle.content}}">
}
@if (!newsArticle?.urlToImage) {
  <img
    src="/assets/images/image-not-found.png"
    alt="{{newsArticle?.urlToImage}}">
}

<!-- After -->
@if (newsArticle?.urlToImage) {
  <img
    src="{{newsArticle.urlToImage}}"
    alt="{{newsArticle.content}}"
    class="news-card-image"
    loading="lazy"
    decodings="async">
}
@if (!newsArticle?.urlToImage) {
  <img
    src="/assets/images/image-not-found.png"
    alt=""
    class="news-card-image news-card-image--placeholder">
}
```

Add to `src/global.scss`:

```scss
.news-card-image {
  aspect-ratio: 16 / 9;
  object-fit: cover;
  width: 100%;
  border-radius: var(--ion-border-radius, 8px);
}

.news-card-image--placeholder {
  filter: grayscale(1) opacity(0.4);
}
```

### Issue 5 — Prevention page is an image wall in a single card

**File:** `src/app/virus/pages/prevention/prevention.page.html` (lines 23–147)

**Problem:** The prevention page is a series of `ion-card`s, each with a header and a
`block-center` div containing 2–8 raw `<img>` tags stacked vertically with no grid, no
captions, and no responsive layout. On mobile this is a tall stack of full-width images;
on desktop it is still a vertical wall. Several `alt` attributes are generic
("WHO safe greetings image 1").

**Fix:** Convert each image group from a `block-center` div of stacked images into a
responsive grid of captioned images. Use Ionic `ion-grid`/`ion-row`/`ion-col` so the images
wrap at specified breakpoints. Each image gets:

- `loading="lazy"`
- a meaningful `alt` text (rewrite "WHO safe greetings image 1" → a real description
  of what the image shows, e.g. "People greeting without physical contact")
- a small caption element below the image when the alt text is not already visible context

Keep the existing `ion-card` wrappers and headers — just change the image group inside each
card from a vertical stack to a responsive grid. Do not reorder or remove images.

```html
<!-- Before -->
<div class="block-center">
  <img src="..." alt="WHO safe greetings image 1">
  <img src="..." alt="WHO safe greetings image 2">
  ...
</div>

<!-- After -->
<ion-grid class="prevention-image-grid">
  <ion-row>
    <ion-col size="12" size-md="6" size-lg="4">
      <figure class="prevention-image">
        <img src="..." alt="People greeting without physical contact" loading="lazy">
        <figcaption>Safe greetings — avoid physical contact</figcaption>
      </figure>
    </ion-col>
    <ion-col size="12" size-md="6" size-lg="4">
      ...
    </ion-col>
  </ion-row>
</ion-grid>
```

CSS to add to `src/global.scss`:

```scss
.prevention-image-grid {
  --ion-grid-columns: 12;
}

.prevention-image {
  margin: 0;
  text-align: center;
}

.prevention-image img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: var(--ion-border-radius, 8px);
  margin-bottom: var(--spacing-sm);
}

.prevention-image figcaption {
  font-size: 0.85rem;
  color: var(--ion-color-medium, #989aa2);
  margin-top: 0;
}
```

### Issue 6 — Donation cards have invalid HTML

**File:** `src/app/donation/pages/cause/cause.page.html` (lines 25–33 and 57–66)

**Problem:** Each donation card nests an `<img>` (with `ion-card-image`) inside a `<p>`:

```html
<p>
  <img ion-card-image
    src="..."
    alt="...">
</p>
```

An `<img>` (a replaced, block-level element) is not valid inside `<p>`. Browsers will
re-structure it, but it is a markup quality bug and can cause layout surprises.

**Fix:** Move the `ion-card-image` out of the `<p>` and into a proper card structure.
For each card:

```html
<!-- Before -->
<ion-card>
  <ion-card-header>
    <ion-card-title>...</ion-card-title>
    <ion-card-subtitle></ion-card-subtitle>
  </ion-card-header>
  <p>
    <img ion-card-image src="..." alt="...">
  </p>
  <ion-card-content>
    <p>...</p>
  </ion-card-content>
  <div>
    <ion-button ...>DONATE</ion-button>
  </div>
</ion-card>

<!-- After -->
<ion-card>
  <ion-card-header>
    <ion-card-title>...</ion-card-title>
    <ion-card-subtitle></ion-card-subtitle>
  </ion-card-header>
  <img ion-card-image
    src="..."
    alt="...">
  <ion-card-content>
    <p>...</p>
  </ion-card-content>
  <div>
    <ion-button ...>DONATE</ion-button>
  </div>
</ion-card>
```

`ion-card-image` is a valid direct child of `ion-card` in Ionic's card API. Move it there
and remove the wrapping `<p>`.

### Issue 7 — Social share image points at a tiny favicon

**File:** `src/index.html` (lines 35, 49, 110)

**Problem:** `og:image`, `twitter:image`, and the JSON-LD `screenshot` all point at
`#{SITE_URL}#/assets/icon/favicon.png` — a 27 KB PNG favicon, not a 1200×630 social card.
Link previews will be weak everywhere.

**Fix:**

1. Create a new asset `src/assets/images/social-share.png` (1200×630, branded COVID-19 Hub
   social card). This changeset does not generate the image — it creates the asset entry with
   a placeholder and wires the reference; a designer/content step can replace the placeholder
   with the real card later. For now use a simple branded placeholder generated from existing
   assets so the reference is valid and the pipeline is exercised.
2. Update the three token references in `src/index.html`:
   - Line 35: `og:image` → `#{SITE_URL}#/assets/images/social-share.png`
   - Line 49: `twitter:image` → `#{SITE_URL}#/assets/images/social-share.png`
   - Line 110: JSON-LD `screenshot` → `#{SITE_URL}#/assets/images/social-share.png`
3. Verify the token substitution pipeline still works (the existing `prepare-deploy.js` replaces
   `#{SITE_URL}#` tokens). If the pipeline does not already handle this path, add the token
   pattern to `prepare-deploy.js`.

For the placeholder asset, generate a simple branded PNG from the existing favicon so the
social card exists, is valid, and the pipeline is exercised, with a comment in the file's
metadata that a real 120 (or a designer) should replace it.

## Non-goals (explicitly out of scope)

- No new colour palette. The app keeps Ionic's default palette for this phase.
- No dark-mode chart colors or chart surface overrides (Phase 3).
- No restructuring the stats dashboard into grouped sections (Phase 2).
- No theming the Angular Material table (Phase 2).
- No skeleton or empty-state components (Phase 2).
- No per-route social images (Phase 3).

## Verification

After the changeset is applied:

1. `npm run lint` passes.
2. `ng build --configuration=production` succeeds and produces `dist/`.
3. `grep -rn "style=\"color: white\"" src/` returns no hits.
4. `grep -rn 'style="border:1px solid #d3d3d3;"' src/` returns no hits.
5. `grep -rn "news-card-image" src/` shows the class is applied in `news-card.component.html`.
6. `grep -rn "prevention-image" src/` shows the grid class is applied in `prevention.page.html`.
7. `grep -rn '<img ion-card-image' src/app/donation/` shows the img is a direct child of
   `ion-card`, not inside `<p>`.
8. `grep -rn "social-share.png" src/index.html` shows the new asset path in `og:image`,
   `twitter:image`, and JSON-LD `screenshot`.
9. Visually smoke-check: news cards have uniform image shape; prevention page has a responsive
   image grid with captions; donation cards are valid HTML; stat card titles no longer have
   a hardcoded white color.
