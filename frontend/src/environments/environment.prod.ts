export const AppConfig = {
  production: true,
  env: 'PROD',
  platform: '#{DEPLOY_TARGET}#',
  developerTools: false,
  enableTracing: false,
  site: {
    url: '#{SITE_URL}#',
    canonicalUrl: '#{CANONICAL_URL}#',
  },
  serviceBasePaths: {
    backend: '#{BACKEND_BASE_URL}#',
  },
};
