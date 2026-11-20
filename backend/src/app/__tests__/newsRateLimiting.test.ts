import express from 'express';
import request from 'supertest';
import rateLimit from 'express-rate-limit';

// Mock the http client so no real NewsAPI call is made
jest.mock('../http/httpClient', () => ({
  getJson: jest.fn().mockResolvedValue({
    body: { articles: [{ title: 'Test article' }] },
  }),
}));

// Import the router after mocking dependencies
import newsRouter from '../routes/news/newsRoutes';

/**
 * Build a minimal Express app that mounts the news router with a 1-req/window
 * limiter override so we can trigger a 429 in tests without needing many calls.
 */
function buildTestApp(maxRequests: number = 1) {
  const app = express();
  app.use(express.json());

  // Override newsSearchLimiter via a local strict limiter mounted before the router
  const testLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: JSON.stringify({ error: 'Too many requests' }),
  });

  app.use('/news', testLimiter, newsRouter);
  return app;
}

describe('GET /news/search — rate limiting', () => {
  it('returns 200 on the first request within the window', async () => {
    const app = buildTestApp(2);
    const res = await request(app).get('/news/search?keyword=covid');
    expect(res.status).toBe(200);
  });

  it('returns 429 once the per-route threshold is exceeded', async () => {
    const app = buildTestApp(1);

    // First request — should succeed
    await request(app).get('/news/search?keyword=covid');

    // Second request — should be rate limited
    const res = await request(app).get('/news/search?keyword=covid');
    expect(res.status).toBe(429);
  });

  it('includes a Retry-After header in the 429 response', async () => {
    const app = buildTestApp(1);

    await request(app).get('/news/search?keyword=covid');
    const res = await request(app).get('/news/search?keyword=covid');

    expect(res.status).toBe(429);
    expect(res.headers).toHaveProperty('retry-after');
  });
});
