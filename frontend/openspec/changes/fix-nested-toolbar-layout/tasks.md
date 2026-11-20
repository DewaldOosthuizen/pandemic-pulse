# Tasks: Correct Nested Toolbars and Main Content Layout

## Issue 1 — One donation navigation toolbar

- [ ] Add a failing template-level regression test proving `DeveloperPage` does not render an `ion-header` or `ion-back-button` (file: `src/app/donation/pages/developer/pages/developer.page.spec.ts`).
- [ ] Run the Developer-page spec with Chrome Headless and verify the new assertion fails against the current duplicate-header template.
- [ ] Remove the Developer page `<ion-header>` toolbar and its now-unused standalone Ionic header/back-button imports (files: `src/app/donation/pages/developer/pages/developer.page.html`, `src/app/donation/pages/developer/pages/developer.page.ts`).
- [ ] Add a matching failing template-level regression test for `CausePage`, because `/donation-tabs/cause` shares the same nested route structure (file: `src/app/donation/pages/cause/cause.page.spec.ts`).
- [ ] Remove the Cause page `<ion-header>` toolbar and its now-unused standalone Ionic header/back-button imports (files: `src/app/donation/pages/cause/cause.page.html`, `src/app/donation/pages/cause/cause.page.ts`).
- [ ] Add or extend the DonationTabs page test to assert that its template retains exactly one back-button toolbar with the `Donations` title (file: `src/app/donation/donation-tabs/donation-tabs.page.spec.ts`).
- [ ] Run the three affected specs and verify they pass.

## Issue 2 — Central app-shell content viewport

- [ ] Add a failing app-shell regression test that asserts the main `ion-router-outlet#main` receives the central content-boundary class or style hook (file: `src/app/app.component.spec.ts`).
- [ ] Inspect the rendered Ionic `ion-router-outlet` and its routed `ion-page` host in a running browser to determine the minimal supported CSS positioning hook; record the chosen host selector in the implementation PR/commit message.
- [ ] Define named app-shell dimensions for the global header and copyright footer, including the top safe-area inset (file: `src/app/app.component.scss`).
- [ ] Constrain the routed main viewport between the persistent application header and footer through the identified app-shell selector (files: `src/app/app.component.html`, `src/app/app.component.scss`).
- [ ] Remove or consolidate conflicting page-header `top` declarations so page sub-toolbars have one predictable position within the routed viewport (file: `src/app/app.component.scss`).
- [ ] Run the AppComponent spec and verify it passes.
- [ ] Run the application and visually verify `/tabs/stats` at desktop and narrow-mobile viewport widths: the first content is below the global toolbar and scrolls without being hidden behind the footer/tab bar.

## Issue 3 — Centred titles with left-aligned back buttons

- [ ] Add failing template assertions for the `page-toolbar-title` class on the Settings, DonationTabs, VirusTabs, and Cause page titles (files: their existing `*.page.spec.ts` files; create focused page specs only where no page spec exists).
- [ ] Add one reusable `.page-toolbar-title` rule in the shared stylesheet selected by the existing style ownership; it must centre text without changing the start-slot control placement.
- [ ] Apply `page-toolbar-title` to Settings, DonationTabs, VirusTabs, and Cause title elements (files: `src/app/settings/pages/settings.page.html`, `src/app/donation/donation-tabs/donation-tabs.page.html`, `src/app/virus/tabs/virus-tabs.page.html`, `src/app/donation/pages/cause/cause.page.html`).
- [ ] Do not apply the class to Developer or Cause child headers removed in Issue 1.
- [ ] Confirm all retained back buttons remain inside `ion-buttons slot="start"`.
- [ ] Run the affected page specs and verify they pass.
- [ ] Visually verify Settings, Donations, Cause (when enabled), and COVID-19 virus-tabs toolbars: the back control is left-aligned and the title is centred.

## Verification

- [ ] Run `CHROME_BIN=/usr/bin/chromium npm run test:ci`.
- [ ] Run `npm run lint`.
- [ ] Run `npm run format:check`.
- [ ] Run `npm run build`.
- [ ] Run `git diff --check` and resolve only whitespace errors introduced by this changeset.
- [ ] Confirm `/donation-tabs/developer` displays exactly one Donations toolbar and back button.
- [ ] Confirm `/tabs/stats` first visible content is entirely below the sticky global toolbar.
- [ ] Confirm every retained back-button toolbar has a left-side back control and visually centred title.
