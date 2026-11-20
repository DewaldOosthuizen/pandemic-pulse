const fs = require('fs-extra');
const xmlbuilder = require('xmlbuilder');
const baseUrl = process.env.CANONICAL_URL || process.env.SITE_URL || 'https://pandemicpulse.ostaranova.com';
const routes = [
  { path: '', priority: 1.0, changefreq: 'weekly', title: 'Pandemic Pulse - Home' },
  { path: '#/tabs/dashboard', priority: 0.9, changefreq: 'daily', title: 'Pandemic Pulse Dashboard' },
  { path: '#/tabs/stats', priority: 0.9, changefreq: 'daily', title: 'COVID-19 Statistics' },
  { path: '#/tabs/news', priority: 0.8, changefreq: 'daily', title: 'COVID-19 News' },
  { path: '#/tabs/activities', priority: 0.7, changefreq: 'weekly', title: 'Activities Generator' },
  { path: '#/tabs/learn', priority: 0.8, changefreq: 'weekly', title: 'Learn' },
  { path: '#/tabs/settings', priority: 0.5, changefreq: 'monthly', title: 'Settings' },
  { path: '#/about', priority: 0.8, changefreq: 'weekly', title: 'About COVID-19' },
  { path: '#/prevention', priority: 0.8, changefreq: 'weekly', title: 'COVID-19 Prevention' },
  { path: '#/vaccine', priority: 0.8, changefreq: 'weekly', title: 'COVID-19 Vaccines' },
  { path: '#/donate', priority: 0.7, changefreq: 'monthly', title: 'Donations' },
  { path: '#/developer', priority: 0.6, changefreq: 'monthly', title: 'Support Developer' },
  { path: '#/cause', priority: 0.7, changefreq: 'monthly', title: 'Support the Cause' }
];

const sitemap = xmlbuilder.create('urlset', { encoding: 'UTF-8' })
  .att('xmlns', 'http://www.sitemaps.org/schemas/sitemap/0.9');

routes.forEach(route => {
  sitemap.ele('url')
    .ele('loc', `${baseUrl}/${route.path}`).up()
    .ele('lastmod', new Date().toISOString()).up()
    .ele('changefreq', route.changefreq || 'monthly').up()
    .ele('priority', route.priority).up();
});

const xml = sitemap.end({ pretty: true });
fs.writeFileSync('src/assets/sitemap.xml', xml);
console.log('sitemap.xml generated successfully');
