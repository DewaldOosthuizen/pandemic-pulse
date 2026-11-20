import { ApplicationConfig } from '@angular/core';
import {
  provideRouter,
  withHashLocation,
  withPreloading,
  PreloadAllModules,
  RouteReuseStrategy,
  Routes,
} from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import {
  provideHttpClient,
  withInterceptorsFromDi,
  HTTP_INTERCEPTORS,
} from '@angular/common/http';
import { IonicRouteStrategy } from '@ionic/angular';
import { provideIonicAngular } from '@ionic/angular/standalone';

import { AppHttpInterceptor } from './common/providers/http.interceptor.service';
import { TabsPage } from './tabs/tabs.page';

const APP_ROUTES: Routes = [
  {
    path: '',
    redirectTo: '/tabs/stats',
    pathMatch: 'full',
  },
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      {
        path: 'stats',
        loadChildren: () =>
          import('./stats/stats.routes').then((m) => m.STATS_ROUTES),
      },
      {
        path: 'news',
        loadChildren: () =>
          import('./news/news.routes').then((m) => m.NEWS_ROUTES),
      },
      {
        path: 'learn',
        loadChildren: () =>
          import('./learn/tabs/virus-tabs.routes').then(
            (m) => m.VIRUS_TABS_ROUTES,
          ),
      },
      {
        path: 'activities',
        loadChildren: () =>
          import('./activities/activity-generator.routes').then(
            (m) => m.ACTIVITY_GENERATOR_ROUTES,
          ),
      },
      {
        path: '',
        redirectTo: 'stats',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: 'settings',
    loadChildren: () =>
      import('./settings/settings.routes').then(
        (m) => m.SETTINGS_ROUTES,
      ),
  },
  {
    path: 'about',
    loadChildren: () =>
      import('./learn/pages/about/about.routes').then(
        (m) => m.ABOUT_ROUTES,
      ),
  },
  {
    path: 'prevention',
    loadChildren: () =>
      import('./learn/pages/prevention/prevention.routes').then(
        (m) => m.PREVENTION_ROUTES,
      ),
  },
  {
    path: 'vaccine',
    loadChildren: () =>
      import('./learn/pages/vaccine/vaccine.routes').then(
        (m) => m.VACCINE_ROUTES,
      ),
  },
  {
    path: 'donate',
    loadChildren: () =>
      import('./donate/donation-tabs/donation-tabs.routes').then(
        (m) => m.DONATION_TABS_ROUTES,
      ),
  },
  {
    path: 'developer',
    loadChildren: () =>
      import('./donate/pages/developer/developer.routes').then(
        (m) => m.DEVELOPER_ROUTES,
      ),
  },
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      APP_ROUTES,
      withPreloading(PreloadAllModules),
      withHashLocation(),
    ),
    provideAnimations(),
    provideHttpClient(withInterceptorsFromDi()),
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: HTTP_INTERCEPTORS, useClass: AppHttpInterceptor, multi: true },
    provideIonicAngular(),
  ],
};
