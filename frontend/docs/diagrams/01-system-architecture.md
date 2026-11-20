# 01 — System Architecture

```mermaid
graph TD
    subgraph Browser["Browser / Mobile (Ionic Capacitor)"]
        AppComp["AppComponent\n(root shell)"]
        PrivBanner["PrivacyConsentBannerComponent"]
        TabsPage["TabsPage\n(tab shell)"]

        subgraph StatsFeature["Stats Feature Module"]
            StatsPage["StatsPage"]
            ContinentGraphs["ContinentGraphsComponent"]
            StatsService["StatsService"]
            StatsQuery["StatsQuery"]
            StatsStore["StatsStore (ELF)"]
        end

        subgraph NewsFeature["News Feature Module"]
            NewsPage["NewsPage"]
            NewsCard["NewsCardComponent"]
            NewsSearch["NewsSearchComponent"]
            NewsService["NewsService"]
            NewsQuery["NewsQuery"]
            NewsStore["NewsStore (ELF)"]
        end

        subgraph VirusFeature["Virus Feature Module"]
            VirusTabs["VirusTabsPage"]
            VaccineCard["VaccineCardComponent"]
            AboutPage["AboutPage"]
            PreventionPage["PreventionPage"]
            VaccinePage["VaccinePage"]
        end

        subgraph SettingsFeature["Settings Feature Module"]
            SettingsPage["SettingsPage"]
            ThemeToggle["ToggleThemeButtonComponent"]
        end

        subgraph ActivityFeature["Activity Generator Module"]
            ActivityPage["ActivitiesPage"]
        end

        subgraph CommonLayer["Common Layer"]
            HttpInterceptor["AppHttpInterceptor"]
            AppHttpService["AppHttpService"]
            PipeModule["NgCustomPipeModule\n(8 pipes)"]
            GoogleAnalytics["GoogleAnalyticsService"]
            PrivacyService["PrivacyConsentService"]
        end
    end

    subgraph ExpressServer["Express Static Server (server.js)"]
        Helmet["Helmet Middleware\n(CSP, HSTS, X-Frame)"]
        StaticServe["express.static dist/"]
        SPAFallback["SPA fallback → index.html"]
    end

    subgraph ExternalAPIs["External APIs"]
        BackendAPI["Express Backend API\n/stats/*, /news/search"]
        GeoAPI["ipapi.co\n(IP geolocation)"]
        GAScript["Google Analytics\n(ga() global)"]
    end

    AppComp --> PrivBanner
    AppComp --> TabsPage
    TabsPage --> StatsPage
    TabsPage --> NewsPage
    TabsPage --> VirusTabs
    TabsPage --> SettingsPage
    TabsPage --> ActivityPage
    StatsPage --> ContinentGraphs
    StatsPage --> StatsService
    ContinentGraphs --> StatsService
    StatsService --> StatsQuery
    StatsQuery --> StatsStore
    StatsService --> BackendAPI
    NewsPage --> NewsCard
    NewsPage --> NewsSearch
    NewsSearch --> NewsService
    NewsService --> NewsQuery
    NewsQuery --> NewsStore
    NewsService --> BackendAPI
    VirusTabs --> VaccineCard
    VirusTabs --> AboutPage
    VirusTabs --> PreventionPage
    VirusTabs --> VaccinePage
    AppHttpService --> GeoAPI
    GoogleAnalytics --> GAScript
    PrivacyService --> PrivBanner
    HttpInterceptor -.->|wraps all HttpClient calls| BackendAPI
    Browser --> ExpressServer
    ExpressServer --> Helmet
    Helmet --> StaticServe
    StaticServe --> SPAFallback
```
