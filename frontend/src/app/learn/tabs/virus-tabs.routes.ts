import { Routes } from '@angular/router';

import { VirusTabsPage } from './virus-tabs.page';

export const VIRUS_TABS_ROUTES: Routes = [
  {
    path: 'virus-tabs',
    component: VirusTabsPage,
    children: [
      {
        path: 'about',
        loadChildren: () =>
          import('../pages/about/about.routes').then((m) => m.ABOUT_ROUTES),
      },
      {
        path: 'prevention',
        loadChildren: () =>
          import('../pages/prevention/prevention.routes').then(
            (m) => m.PREVENTION_ROUTES,
          ),
      },
      {
        path: 'vaccine',
        loadChildren: () =>
          import('../pages/vaccine/vaccine.routes').then(
            (m) => m.VACCINE_ROUTES,
          ),
      },
      {
        path: '',
        redirectTo: 'about',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: 'virus-tabs',
    pathMatch: 'full',
  },
];
