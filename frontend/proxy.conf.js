const PROXY_CONFIG = [
  {
    context: [
      '/stats/',
      '/vaccine/',
      '/news/',
      '/quotes/',
      '/activity-generator/',
    ],
    target: 'http://localhost:3203',
    secure: false,
    changeOrigin: true,
    logLevel: 'debug'
  }
];
module.exports = PROXY_CONFIG;
