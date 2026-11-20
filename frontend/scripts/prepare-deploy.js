const fs = require('fs');
const path = require('path');
const xmlbuilder = require('xmlbuilder');

const projectRoot = path.resolve(__dirname, '..');
const generatedRoot = path.join(projectRoot, '.generated');
const generatedSrcDir = path.join(generatedRoot, 'src');
const generatedAssetsDir = path.join(generatedSrcDir, 'assets');

const routes = [
  { path: '', priority: 1.0, changefreq: 'weekly', title: 'Pandemic Pulse - Home' },
  { path: '#/tabs/stats', priority: 0.9, changefreq: 'daily', title: 'COVID-19 Statistics' },
  { path: '#/tabs/news', priority: 0.8, changefreq: 'daily', title: 'COVID-19 News' },
  { path: '#/tabs/activities', priority: 0.7, changefreq: 'weekly', title: 'Activities Generator' },
  { path: '#/tabs/settings', priority: 0.5, changefreq: 'monthly', title: 'Settings' },
  { path: '#/the-virus', priority: 0.8, changefreq: 'weekly', title: 'About COVID-19 Virus' },
  { path: '#/about', priority: 0.8, changefreq: 'weekly', title: 'About COVID-19' },
  { path: '#/prevention', priority: 0.8, changefreq: 'weekly', title: 'COVID-19 Prevention' },
  { path: '#/vaccine', priority: 0.8, changefreq: 'weekly', title: 'COVID-19 Vaccines' },
  { path: '#/donation-tabs', priority: 0.7, changefreq: 'monthly', title: 'Donations' },
  { path: '#/developer', priority: 0.6, changefreq: 'monthly', title: 'Support Developer' },
  { path: '#/cause', priority: 0.7, changefreq: 'monthly', title: 'Support the Cause' }
];

function logInfo(message) {
  console.log(`[prepare-deploy] INFO: ${message}`);
}

function logDebug(message) {
  console.log(`[prepare-deploy] DEBUG: ${message}`);
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function readFile(relativePath) {
  const absolutePath = path.join(projectRoot, relativePath);
  return fs.readFileSync(absolutePath, 'utf8');
}

function writeGeneratedFile(relativePath, content) {
  const absolutePath = path.join(generatedRoot, relativePath);
  ensureDir(path.dirname(absolutePath));
  fs.writeFileSync(absolutePath, content, 'utf8');
  logInfo(`Wrote generated file ${path.relative(projectRoot, absolutePath)}`);
}

function getEnv(name, fallback) {
  const candidates = [name, `APPSETTING_${name}`];

  for (const candidate of candidates) {
    const value = process.env[candidate];
    if (value && value.trim().length > 0) {
      return value.trim();
    }
  }

  return fallback;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceTokens(content, replacements, fileLabel) {
  let result = content;

  for (const [token, value] of Object.entries(replacements)) {
    const pattern = new RegExp(escapeRegExp(token), 'g');
    result = result.replace(pattern, value);
  }

  const unresolvedTokens = result.match(/#\{[A-Z0-9_]+\}#/g) || [];
  if (unresolvedTokens.length > 0) {
    throw new Error(`${fileLabel} still contains unresolved tokens: ${[...new Set(unresolvedTokens)].join(', ')}`);
  }

  return result;
}

function buildRobotsContent({ robotsIndex, siteUrl }) {
  const lines = [
    '# Allow all crawlers access to all content',
    'User-agent: *'
  ];

  if (robotsIndex) {
    lines.push('Allow: /');
  } else {
    lines.push('Disallow: /');
  }

  lines.push(
    '',
    '# Specific guidelines for major search engines',
    'User-agent: Googlebot'
  );

  if (robotsIndex) {
    lines.push('Allow: /');
  } else {
    lines.push('Disallow: /');
  }

  lines.push(
    '',
    'User-agent: Bingbot'
  );

  if (robotsIndex) {
    lines.push('Allow: /');
  } else {
    lines.push('Disallow: /');
  }

  lines.push(
    '',
    'User-agent: Slurp'
  );

  if (robotsIndex) {
    lines.push('Allow: /');
  } else {
    lines.push('Disallow: /');
  }

  if (robotsIndex) {
    lines.push(
      '',
      '# Disallow access to private or dynamic content',
      'Disallow: /api/',
      'Disallow: /admin/',
      'Disallow: /*.json$',
      'Disallow: /*?*utm_*',
      'Disallow: /*?*fbclid*',
      '',
      '# Allow access to static assets',
      'Allow: /assets/',
      'Allow: /*.css',
      'Allow: /*.js',
      'Allow: /*.png',
      'Allow: /*.jpg',
      'Allow: /*.svg',
      'Allow: /*.ico',
      '',
      '# Crawl-delay (optional)',
      'Crawl-delay: 1'
    );
  }

  lines.push('', `Sitemap: ${siteUrl}/sitemap.xml`, '');
  return lines.join('\n');
}

function buildSitemapXml(siteUrl) {
  const sitemap = xmlbuilder.create('urlset', { encoding: 'UTF-8' })
    .att('xmlns', 'http://www.sitemaps.org/schemas/sitemap/0.9');

  const timestamp = new Date().toISOString();
  routes.forEach((route) => {
    sitemap.ele('url')
      .ele('loc', `${siteUrl}/${route.path}`).up()
      .ele('lastmod', timestamp).up()
      .ele('changefreq', route.changefreq).up()
      .ele('priority', route.priority).up();
  });

  return sitemap.end({ pretty: true });
}

function main() {
  logInfo('Starting deployment preparation');

  ensureDir(generatedSrcDir);
  ensureDir(generatedAssetsDir);

  const deployTarget = getEnv('DEPLOY_TARGET', 'LOCAL');
  const siteUrl = getEnv('SITE_URL', 'https://pandemicpulse.ostaranova.com');
  const canonicalUrl = getEnv('CANONICAL_URL', siteUrl);
  const PROD_BACKEND = 'https://covid19-hub-backend.vercel.app';
  const backendBaseUrl = (() => {
    const v = getEnv('BACKEND_BASE_URL', PROD_BACKEND);
    // Guard against relative paths or empty values being injected by the build environment.
    // A relative path would cause every API call to resolve against the frontend domain.
    if (!v || !v.startsWith('http')) {
      console.warn(`[prepare-deploy] WARN: BACKEND_BASE_URL ("${v}") is not an absolute URL — falling back to ${PROD_BACKEND}`);
      return PROD_BACKEND;
    }
    return v;
  })();
  const robotsIndex = getEnv('ROBOTS_INDEX', canonicalUrl === siteUrl ? 'true' : 'false').toLowerCase() === 'true';
  const robotsMetaContent = robotsIndex ? 'index, follow' : 'noindex, nofollow';

  logInfo(`Deployment target: ${deployTarget}`);
  logInfo(`Site URL: ${siteUrl}`);
  logInfo(`Canonical URL: ${canonicalUrl}`);
  logInfo(`Backend URL: ${backendBaseUrl}`);
  logInfo(`Robots indexable: ${robotsIndex}`);

  const replacements = {
    '#{DEPLOY_TARGET}#': deployTarget,
    '#{SITE_URL}#': siteUrl,
    '#{CANONICAL_URL}#': canonicalUrl,
    '#{BACKEND_BASE_URL}#': backendBaseUrl,
    '#{ROBOTS_META}#': robotsMetaContent,
    '#{ROBOTS_INDEXABLE}#': String(robotsIndex)
  };

  const environmentProd = replaceTokens(
    readFile('src/environments/environment.prod.ts'),
    replacements,
    'environment.prod.ts'
  );
  writeGeneratedFile('src/environments/environment.prod.ts', environmentProd);

  const indexHtml = replaceTokens(
    readFile('src/index.html'),
    replacements,
    'src/index.html'
  );
  writeGeneratedFile('src/index.html', indexHtml);

  const robotsTxt = buildRobotsContent({ robotsIndex, siteUrl: canonicalUrl });
  writeGeneratedFile('src/assets/robots.txt', robotsTxt);

  const sitemapXml = buildSitemapXml(canonicalUrl);
  writeGeneratedFile('src/assets/sitemap.xml', `${sitemapXml}\n`);

  logInfo('Deployment preparation complete');
}

main();
