// This file can be replaced during build by using the `fileReplacements` array.
// `ng build --prod` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const AppConfig = {
  production: false,
  env: 'LOCAL',
  platform: 'LOCAL',
  developerTools: true,
  enableTracing: false,
  serviceBasePaths: {
    // Use the deployed backend in local dev to avoid CORS failures from
    // absolute localhost URLs when the backend is not CORS-enabled for the dev origin.
    backend: 'http://localhost:3201',
  },
};

/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/dist/zone-error';  // Included with Angular CLI.
