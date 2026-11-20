# ADD-008 — Pandemic Pulse UX Rework Decisions

| Field | Value |
|-------|-------|
| Status | In Progress |
| Date | 2026-09-06 |
| Author | Dewald Oosthuizen |

## Outcome

This ADD captures the branding, analytics, and route/navigation decisions made for the full Ionic UX rework.

## App Identity

- New app name: **Pandemic Pulse**
- Tagline: **Pandemic Pulse — Global COVID-19 Monitoring Dashboard**
- Footer brand: **Ostara Nova** remains as the offering/brand owner.
- Brand scope: COVID-specific. No planned expansion to broader global-health APIs unless explicitly scoped later.

## Analytics

- Replace Google Analytics with **GoatCounter**.
- Recommended snippet:

```html
<script data-goatcounter="https://agiletools.goatcounter.com/count"
        async src="//gc.zgo.at/count.js"></script>
```

- Rationale: privacy-friendly, lightweight, and appropriate for a static-hosted SPA.

## Navigation / Route Architecture

Target route model:

- `/` → redirect to `/dashboard`
- `/dashboard` → unified home experience
- `/stats` → detailed country/continent stats
- `/news` → news search and results
- `/learn` → about, prevention, vaccine
- `/activities` → activity generator
- `/donate` → consolidated donation flow
- `/settings` → preferences, theme, export

## Visual Identity

- Full refresh planned: app icons, favicon, social share image.
- New global design token system to replace scattered Ionic defaults and ad-hoc colors.
- Keep existing donation channels; redesign presentation only.

## Deployment

- Vercel static hosting only.
- Replace existing deploy workflow with CalVer release pipeline: lint → test → build → version/tag → Vercel deploy.
- Add PR gate workflow for lint/test/build.

## Implementation Notes

- Existing feature folders can stay in place; rename/consolidate pages/components only if it improves clarity.
- Preserve feature parity during rework.
- Update docs alongside code changes.
