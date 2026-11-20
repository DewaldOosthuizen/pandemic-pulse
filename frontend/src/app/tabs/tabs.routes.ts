import { Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

export const TABS_ROUTES: Routes = [
  {
    path: '',
    component: TabsPage,
    children: [
      {
        path: 'stats',
        loadChildren: () =>
          import('../stats/stats.routes').then((m) => m.STATS_ROUTES),
      },
      {
        path: 'news',
        loadChildren: () =>
          import('../news/news.routes').then((m) => m.NEWS_ROUTES),
      },
      {
        path: 'learn',
        loadChildren: () =>
          import('../learn/tabs/virus-tabs.routes').then(
            (m) => m.VIRUS_TABS_ROUTES,
          ),
      },
      {
        path: 'activities',
        loadChildren: () =>
          import('../activities/activity-generator.routes').then(
            (m) => m.ACTIVITY_GENERATOR_ROUTES,
          ),
      },
      {
        path: 'settings',
        loadChildren: () =>
          import('../settings/settings.routes').then(
            (m) => m.SETTINGS_ROUTES,
          ),
      },
    ],
  },
];
