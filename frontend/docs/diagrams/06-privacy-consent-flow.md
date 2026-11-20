# 06 — Privacy Consent Banner State Machine

`PrivacyConsentService` drives a `BehaviorSubject<boolean>` that controls the
visibility of `PrivacyConsentBannerComponent`. The banner is shown until the user
explicitly accepts; consent is not persisted across sessions (no localStorage).

```mermaid
stateDiagram-v2
    [*] --> ConsentPending : App bootstrap\nconsentGiven$ = false

    ConsentPending --> BannerVisible : PrivacyConsentBannerComponent\nobserves (consentGiven$ | async) === false

    BannerVisible --> ConsentGranted : User clicks "Accept"\n→ privacyConsent.grantConsent()\n→ consentGiven$.next(true)

    ConsentGranted --> BannerHidden : @if block re-evaluates\n→ banner removed from DOM

    BannerHidden --> [*]

    note right of ConsentPending
        Consent state lives only in memory.
        Refreshing the page resets to ConsentPending.
        Future: persist granted consent in localStorage
        to avoid showing the banner on every visit.
    end note
```

### Component wiring

```
PrivacyConsentService (providedIn: root)
  └─ consentGiven$: BehaviorSubject<boolean>   ← initial false

PrivacyConsentBannerComponent (declared in AppModule)
  └─ template: @if ((privacyConsent.consentGiven$ | async) === false) { ... }
  └─ accept(): privacyConsent.grantConsent()
```

The `@if` control-flow block (Angular 17+ syntax) replaces the deprecated
`*ngIf="!(obs | async)"` pattern, which was incompatible with the new `@if`
true-condition requirement (see ADD-001 for the standalone/control-flow context).
