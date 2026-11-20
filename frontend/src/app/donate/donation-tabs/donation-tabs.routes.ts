import { Routes } from '@angular/router';

import { DonationTabsPage } from './donation-tabs.page';

export const DONATION_TABS_ROUTES: Routes = [
  {
    path: '',
    component: DonationTabsPage,
    children: [
      {
        path: 'developer',
        loadChildren: () =>
          import('../pages/developer/developer.routes').then(
            (m) => m.DEVELOPER_ROUTES,
          ),
      },
      {
        path: '',
        redirectTo: 'developer',
        pathMatch: 'full',
      },
    ],
  },
];
