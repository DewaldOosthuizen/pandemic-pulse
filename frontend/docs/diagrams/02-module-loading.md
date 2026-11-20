# 02 — Angular Bootstrap and Lazy Module Loading

```mermaid
sequenceDiagram
    participant Browser
    participant Angular as Angular Runtime
    participant AppModule
    participant Router as Angular Router
    participant LazyModule as Feature Module (lazy)

    Browser->>Angular: Load index.html + main.js (initial bundle)
    Angular->>AppModule: bootstrap(AppComponent)
    AppModule->>AppModule: Register IonicRouteStrategy, HTTP_INTERCEPTORS,<br/>provideHttpClient(), MaterialModule, SettingsPageModule
    AppModule->>Router: forRoot(routes, { useHash:true, PreloadAllModules })
    Router->>Browser: Render AppComponent shell + TabsPage (eager)

    Note over Router,LazyModule: First navigation to a feature route (e.g. /the-virus)

    Browser->>Router: Navigate to /the-virus
    Router->>LazyModule: loadChildren() → import('./virus/tabs/virus-tabs.module')
    LazyModule-->>Router: VirusTabsPageModule registered
    Router->>Browser: Activate VirusTabsPage route

    Note over Router,LazyModule: Background preloading (PreloadAllModules strategy)

    Router->>LazyModule: Preload all remaining lazy modules while browser is idle
    LazyModule-->>Router: All feature modules preloaded

    Note over Browser,Router: Unknown path fallback

    Browser->>Router: Navigate to unknown path
    Router->>Browser: Redirect → /tabs/stats (wildcard ** route)
```
