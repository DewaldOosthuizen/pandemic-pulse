# ADD-001 — NgModule-Based Architecture (Non-Standalone Components)

| Field      | Value                        |
|------------|------------------------------|
| Status     | Accepted                     |
| Date       | 2021-01-01                   |
| Author     | Dewald Oosthuizen            |
| Relates to | ADD-002 (lazy feature modules) |

---

## Context

The project was initialised with Angular's classic NgModule model. At the time of
initial development, standalone components (introduced in Angular 14 as a developer
preview, stable from Angular 17) were not yet available or widely adopted.

All components are declared in feature NgModules. `AppModule` bootstraps the root
component and imports shared modules (IonicModule, CommonModule, FormsModule,
BrowserAnimationsModule, MaterialModule). Every feature area (stats, news, virus,
donation, settings, activity-generator) has its own NgModule with a corresponding
routing module.

The ESLint rules `@angular-eslint/prefer-standalone` and
`@angular-eslint/prefer-inject` are present in `.eslintrc.json` but configured as
`"warn"` rather than `"error"` — acknowledging the migration advisory without
blocking CI.

---

## Decision

Retain the NgModule architecture for the current codebase. Do not perform a big-bang
migration to standalone components. The migration advisory warnings remain as a
documented reminder for a future incremental migration sprint.

---

## Options Considered

| Option | Description | Verdict |
|--------|-------------|---------|
| Big-bang migration to standalone | Convert all components in one pass | Rejected — high risk, large diff, no business value in isolation |
| Incremental migration | Convert one feature module at a time | Deferred — valid future path, tracked via ESLint warn |
| Keep NgModule as-is | Retain current structure | Accepted |

---

## Consequences

Positive:
- Zero migration risk; codebase remains stable.
- All existing tests and routing continue to function unchanged.
- ESLint warns on new components to guide future authors toward standalone.

Negative / Trade-offs:
- `AppModule` will grow if new shared concerns are added without discipline.
- The NgModule boilerplate (declarations, imports per module) is more verbose than
  standalone equivalents.
- Migration debt is real; each new NgModule-based component adds to the eventual
  migration surface.
