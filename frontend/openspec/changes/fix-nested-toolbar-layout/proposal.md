# Correct Nested Toolbars and Main Content Layout

## Overview

The global application toolbar was made sticky, but routed Ionic pages are rendered by `ion-router-outlet` independently of that header. As a result, primary page content can begin behind the sticky application toolbar. The donation route also renders a parent `DonationTabsPage` toolbar and a child `DeveloperPage` toolbar, producing duplicate titles and back buttons. This change makes the shell reserve space for the persistent toolbar, keeps exactly one navigation toolbar per donation child route, and applies a consistent centred-title treatment to all remaining page toolbars with left-aligned back buttons.

## Issues

### Issue 1 — Nested donation pages render duplicate navigation toolbars

**Files:** `src/app/donation/donation-tabs/donation-tabs.page.html` (lines 1-8), `src/app/donation/pages/developer/pages/developer.page.html` (lines 1-8), `src/app/donation/pages/cause/cause.page.html` (lines 1-8).

**Problem:** `/donation-tabs/developer` is a child of `DonationTabsPage`. The parent template renders the Donations toolbar, then the child template independently renders a Developer toolbar. Both include a back button, so the user sees two stacked toolbars. The same structural duplication exists for the `/donation-tabs/cause` child route.

**Fix:** Keep the parent Donations toolbar as the sole navigation toolbar for the donation-tab route and remove the child-level headers from both donation child page templates. The parent title remains `Donations`; its existing back button remains the only back action for every donation child.

```html
<!-- Before: parent and child both render a back-button toolbar -->
<!-- donation-tabs.page.html -->
<ion-header>...<ion-title>Donations</ion-title>...</ion-header>

<!-- developer.page.html -->
<ion-header>...<ion-title>Developer</ion-title>...</ion-header>

<!-- After: only the parent owns donation navigation -->
<!-- donation-tabs.page.html -->
<ion-header>...<ion-title class="page-toolbar-title">Donations</ion-title>...</ion-header>

<!-- developer.page.html -->
<ion-content>...</ion-content>
```

### Issue 2 — Routed main-page content begins below neither the fixed app toolbar nor the fixed footer

**Files:** `src/app/app.component.html` (lines 1-30), `src/app/app.component.scss` (lines 14-61).

**Problem:** The app-level header is positioned sticky above routed pages, while `ion-router-outlet#main` creates routed page hosts that do not reserve its height. On primary routes such as `/tabs/stats`, the first content is therefore obscured by the global toolbar. The app shell must own the viewport offsets rather than attempting to offset every feature page individually.

**Fix:** Define app-shell dimensions once and constrain the main router-outlet/page viewport between the global header and the fixed copyright footer. Remove or adjust conflicting descendant `ion-page` header offsets so a page header is positioned relative to the routed content viewport rather than receiving the global header offset twice. Preserve safe-area inset support and the bottom tab-bar/footer relationship.

```scss
/* Before: routed pages are not given a top content boundary. */
ion-header.app-header {
  position: sticky !important;
  top: 0 !important;
}

/* After: the app shell reserves the header before routed pages render. */
:root {
  --app-header-height: 60px;
  --app-footer-height: 40px;
}

ion-router-outlet#main {
  top: calc(env(safe-area-inset-top, 0px) + var(--app-header-height));
  bottom: var(--app-footer-height);
}
```

The implementation must use the Ionic-supported positioning mechanism appropriate to the rendered `ion-router-outlet` host; it must not introduce per-page top margins or arbitrary pixel offsets.

### Issue 3 — Page toolbar titles with back buttons are not consistently centred

**Files:** `src/app/settings/pages/settings.page.html` (lines 1-8), `src/app/donation/donation-tabs/donation-tabs.page.html` (lines 1-8), `src/app/donation/pages/cause/cause.page.html` (lines 1-8), `src/app/virus/tabs/virus-tabs.page.html` (lines 1-8), and a shared stylesheet selected during implementation.

**Problem:** Toolbars without navigation controls already use the `content content--text-center` pattern. The titles in toolbars that contain an `ion-back-button` rely on Ionic defaults and display beside the left-aligned control instead of visually centred in the toolbar.

**Fix:** Introduce one reusable, page-toolbar title class that centres the `ion-title` independently of the start-slot back button. Apply it to all remaining page-level toolbars that retain a back button. Keep every `ion-buttons slot="start"` and `ion-back-button` in the start slot; do not move navigation controls or duplicate titles. Do not apply this class to the removed developer/cause child headers.

```html
<!-- Before -->
<ion-buttons slot="start">
  <ion-back-button defaultHref="/tabs/stats"></ion-back-button>
</ion-buttons>
<ion-title>Settings</ion-title>

<!-- After -->
<ion-buttons slot="start">
  <ion-back-button defaultHref="/tabs/stats"></ion-back-button>
</ion-buttons>
<ion-title class="page-toolbar-title">Settings</ion-title>
```

```scss
/* Shared utility: content remains centred while navigation stays in the start slot. */
.page-toolbar-title {
  text-align: center;
}
```

## Cross-Cutting Notes

- Issue 1 must precede Issue 3 for donation children: Developer and Cause headers are removed, so no title styling should be added to them.
- Issue 2 is app-shell layout work. It must be solved centrally in `AppComponent`, not with route-specific padding on Stats, Settings, Donations, or another feature page.
- Existing styling uses `!important` for Ionic positioning. The implementation must minimise its use, remove superseded rules, and avoid accumulating contradictory `top` declarations.

## Verification

1. Add template-level regression coverage proving the Developer child page no longer contains an `ion-header`, and the donation tabs page contains the single Donations navigation toolbar.
2. Add coverage for the shared centred-title class on each page toolbar that still owns a back button: Settings, Donations, Cause (if enabled), and COVID-19 virus tabs.
3. Start the application and visually smoke-test `/tabs/stats` at desktop and narrow-mobile widths: the first main-page content begins below the global toolbar and remains reachable above the footer/tab bar.
4. Navigate to `/donation-tabs/developer`: exactly one toolbar and one back button are visible; its title is Donations and centred.
5. Navigate to `/settings` and `/the-virus`: the back button is left-aligned and the title is centred.
6. Verify safe-area behaviour using an environment/device emulator that supplies `safe-area-inset-top`, if available.
7. Run `CHROME_BIN=/usr/bin/chromium npm run test:ci`, `npm run lint`, `npm run format:check`, and `npm run build`.
8. Run `git diff --check` and confirm no whitespace errors are introduced.
