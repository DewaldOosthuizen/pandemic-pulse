jest.mock('../http/httpClient');
// Bypass rate limiting in unit tests — newsRoutes.test.ts exercises business logic,
// not rate-limit behaviour (covered separately in newsRateLimiting.test.ts).
jest.mock('express-rate-limit', () => () => (_req: any, _res: any, next: any) => next());

import request from 'supertest';
import express from 'express';
import { getJson } from '../http/httpClient';

import newsRouter from '../routes/news/newsRoutes';

const app = express();
app.use('/news', newsRouter);

const mockGetJson = getJson as jest.MockedFunction<typeof getJson>;

describe('GET /news/search', () => {
  afterEach(() => jest.clearAllMocks());

  it('returns 200 when upstream returns articles', async () => {
    const payload = { articles: [{ title: 'test' }] };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const res = await request(app).get('/news/search');
    expect(res.status).toBe(200);
    expect(res.body.payload.articles).toBeDefined();
    expect(mockGetJson).toHaveBeenCalledWith(
      'https://newsapi.org/v2/everything?sortBy=publishedAt&page=1&pageSize=25&apiKey='
    );
  });

  it('returns 504 when upstream request timeout fires', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('Upstream timeout'));
    const res = await request(app).get('/news/search');
    expect(res.status).toBe(504);
    expect(res.body.status).toBe(504);
  });

  it('returns 502 when upstream request emits a non-timeout error', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('connection refused'));
    const res = await request(app).get('/news/search');
    expect(res.status).toBe(502);
    expect(res.body.status).toBe(502);
  });

  it('returns 502 when upstream response body is invalid JSON (JSON parse error is not a timeout)', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('JSON parse error: ...'));
    const res = await request(app).get('/news/search');
    expect(res.status).toBe(502);
    expect(res.body.status).toBe(502);
  });

  it('returns 500 when upstream returns a response without articles', async () => {
    const payload = { status: 'error', message: 'apiKeyInvalid' };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const res = await request(app).get('/news/search');
    expect(res.status).toBe(500);
    expect(res.body.status).toBe(500);
  });

  it('sends exactly one response on timeout (no double-send)', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('Upstream timeout'));
    const responses: number[] = [];
    const testApp = express();
    testApp.use((_req, res, next) => {
      const originalEnd = res.end.bind(res);
      (res as any).end = (...args: any[]) => {
        responses.push(res.statusCode);
        return originalEnd(...args);
      };
      next();
    });
    testApp.use('/news', newsRouter);
    await request(testApp).get('/news/search');
    expect(responses).toHaveLength(1);
    expect(responses[0]).toBe(504);
  });

  it('sends exactly one response on network error (no double-send)', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('connection refused'));
    const responses: number[] = [];
    const testApp = express();
    testApp.use((_req, res, next) => {
      const originalEnd = res.end.bind(res);
      (res as any).end = (...args: any[]) => {
        responses.push(res.statusCode);
        return originalEnd(...args);
      };
      next();
    });
    testApp.use('/news', newsRouter);
    await request(testApp).get('/news/search');
    expect(responses).toHaveLength(1);
    expect(responses[0]).toBe(502);
  });
});

describe('GET /news/search - input validation', () => {
  it('returns 400 for invalid language code', async () => {
    const res = await request(app).get('/news/search?language=xx');
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });
});

describe('GET /news/search - query parameter branches', () => {
  afterEach(() => jest.clearAllMocks());

  it('returns 200 with keyword param (covers checkKeywords branch)', async () => {
    const payload = { articles: [{ title: 'covid' }] };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const res = await request(app).get('/news/search?keyword=covid');
    expect(res.status).toBe(200);
  });

  it('returns 200 with valid language param (covers checkLanguage valid branch)', async () => {
    const payload = { articles: [{ title: 'news' }] };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const res = await request(app).get('/news/search?language=en');
    expect(res.status).toBe(200);
  });

  it('returns 200 with valid page number param (covers checkPage numeric branch)', async () => {
    const payload = { articles: [{ title: 'news' }] };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const res = await request(app).get('/news/search?page=2');
    expect(res.status).toBe(200);
  });

  it('returns 200 with keyword and language together (covers sep ternary second branch)', async () => {
    const payload = { articles: [{ title: 'news' }] };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const res = await request(app).get('/news/search?keyword=covid&language=en');
    expect(res.status).toBe(200);
    expect(mockGetJson).toHaveBeenCalledWith(
      'https://newsapi.org/v2/everything?q=covid&language=en&sortBy=publishedAt&page=1&pageSize=25&apiKey='
    );
  });
});

describe('GET /news/search - keyword and page validation', () => {
  afterEach(() => jest.clearAllMocks());

  it('returns 200 with an empty keyword (omitted)', async () => {
    const payload = { articles: [{ title: 'news' }] };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const res = await request(app).get('/news/search');
    expect(res.status).toBe(200);
  });

  it('returns 400 when keyword exceeds 200 characters', async () => {
    const longKeyword = 'a'.repeat(201);
    const res = await request(app).get(`/news/search?keyword=${longKeyword}`);
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });

  it('returns 400 when page is non-numeric', async () => {
    const res = await request(app).get('/news/search?page=abc');
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });

  it('returns 400 when page is less than 1', async () => {
    const res = await request(app).get('/news/search?page=0');
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });

  it('returns 400 when page is negative', async () => {
    const res = await request(app).get('/news/search?page=-5');
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });

  it('returns 400 when page exceeds 100', async () => {
    const res = await request(app).get('/news/search?page=101');
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });

  it('returns 200 for page at the upper boundary (100)', async () => {
    const payload = { articles: [{ title: 'news' }] };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const res = await request(app).get('/news/search?page=100');
    expect(res.status).toBe(200);
  });

  it('returns 200 for keyword at the boundary (exactly 200 characters)', async () => {
    const payload = { articles: [{ title: 'news' }] };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const keyword = 'a'.repeat(200);
    const res = await request(app).get(`/news/search?keyword=${keyword}`);
    expect(res.status).toBe(200);
  });

  it('rethrows non-ValidationError from validation block (Express error handler returns 500)', async () => {
    jest.spyOn(require('../utils/inputValidation'), 'validateKeyword').mockImplementationOnce(() => {
      throw new TypeError('unexpected internal error');
    });
    // The TypeError is not a ValidationError so it escapes the try/catch and
    // reaches Express's default error handler, which returns a 500.
    const res = await request(app)
      .get('/news/search')
      .ok(() => true);
    expect(res.status).toBe(500);
  });

  it('uses requestId from res.locals when present (covers ?? branch on requestId)', async () => {
    const appWithRequestId = express();
    appWithRequestId.use((_req, res, next) => {
      res.locals['requestId'] = 'test-request-id';
      next();
    });
    appWithRequestId.use('/news', newsRouter);
    const payload = { articles: [{ title: 'news' }] };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const res = await request(appWithRequestId).get('/news/search');
    expect(res.status).toBe(200);
  });

  it('uses NEWS_API_KEY env var when set (covers ?? branch on apiKey)', async () => {
    process.env['APPSETTING_NEWS_API_KEY'] = 'test-key';
    const payload = { articles: [{ title: 'news' }] };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const res = await request(app).get('/news/search');
    expect(res.status).toBe(200);
    expect(mockGetJson).toHaveBeenCalledWith(
      'https://newsapi.org/v2/everything?sortBy=publishedAt&page=1&pageSize=25&apiKey=test-key'
    );
    delete process.env['APPSETTING_NEWS_API_KEY'];
  });

  it('trims whitespace from NEWS_API_KEY before sending upstream', async () => {
    process.env['APPSETTING_NEWS_API_KEY'] = '  test-key  ';
    const payload = { articles: [{ title: 'news' }] };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const res = await request(app).get('/news/search');
    expect(res.status).toBe(200);
    expect(mockGetJson).toHaveBeenCalledWith(
      'https://newsapi.org/v2/everything?sortBy=publishedAt&page=1&pageSize=25&apiKey=test-key'
    );
    delete process.env['APPSETTING_NEWS_API_KEY'];
  });
});
