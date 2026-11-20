import express from 'express';
import rateLimit from 'express-rate-limit';
import { getLogger } from '../../config/loggerConfig';
import { getRateLimitStore } from '../../config/rateLimitStoreConfig';
import { ResourceHandler } from '../../resource-response-handling/resourceResponseHandler';
import { getJson } from '../../http/httpClient';
import { validateLanguage, validateKeyword, validatePage, ValidationError } from '../../utils/inputValidation';
import { upstreamStatus } from '../../utils/errorUtils';

const log = getLogger('newsRoutes');
const router: express.Router = express.Router();
const basePath = 'newsapi.org';
const searchPath = '/v2/everything';

interface NewsArticle {
  source: { id: string | null; name: string };
  author: string | null;
  title: string;
  description: string | null;
  url: string;
  publishedAt: string;
  content: string | null;
}

interface NewsApiResponse {
  status: string;
  totalResults: number;
  articles: NewsArticle[];
}

export const newsSearchLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: JSON.stringify({ error: 'Too many requests to /news/search. Please retry after the window expires.' }),
  store: getRateLimitStore('news-search'),
});

router.get('/search', newsSearchLimiter, async (req, res) => {
  const requestId = (res.locals['requestId'] as string | undefined) ?? 'unknown';
  // safeUrl contains no API key and is safe to log.
  // requestUrl appends the key only for the actual upstream HTTPS call.
  // This separation ensures the secret never appears in any log output.
  const safeUrl = new URL(`https://${basePath}${searchPath}`);

  try {
    const keyword = validateKeyword(req.query.keyword);
    if (keyword) {
      safeUrl.searchParams.set('q', keyword);
    }
    checkLanguage(safeUrl, req.query.language);
    const page = validatePage(req.query.page);
    safeUrl.searchParams.set('sortBy', 'publishedAt');
    safeUrl.searchParams.set('page', String(page));
    safeUrl.searchParams.set('pageSize', '25');
  } catch (e) {
    if (e instanceof ValidationError) {
      return res.status(400).send(ResourceHandler.returnError(e.message, null, 400));
    }
    throw e;
  }

  log.info(() => `[${requestId}] URL for news search: ${safeUrl.host}${safeUrl.pathname}${safeUrl.search}`);

  const requestUrl = new URL(safeUrl.toString());
  requestUrl.searchParams.set('apiKey', (process.env.APPSETTING_NEWS_API_KEY ?? '').trim());

  try {
    const { body } = await getJson<NewsApiResponse>(requestUrl.toString());
    if (body.articles) {
      res.status(200).send(ResourceHandler.returnSuccess('Successfully retrieved news', body));
    } else {
      log.error(() => `[${requestId}] ${JSON.stringify(body)}`);
      res.status(500).send(ResourceHandler.returnError('Failed to retrieve news', body));
    }
  } catch (err: unknown) {
    log.error(() => `[${requestId}] Failed to retrieve news: ${String(err)}`);
    const status = upstreamStatus(err);
    res.status(status).send(ResourceHandler.returnError('Failed to retrieve news', err, status));
  }
});

type QueryValue = express.Request['query'][string];

function checkLanguage(url: URL, language: QueryValue): void {
  if (language) {
    const validated = validateLanguage(language);
    url.searchParams.set('language', validated);
  }
}

export default router;
