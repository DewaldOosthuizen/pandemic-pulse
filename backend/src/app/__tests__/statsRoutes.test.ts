jest.mock('../http/httpClient');

import request from 'supertest';
import express from 'express';
import { getJson } from '../http/httpClient';

import statsRouter from '../routes/stats/statsRoutes';

const app = express();
app.use('/stats', statsRouter);

const mockGetJson = getJson as jest.MockedFunction<typeof getJson>;

describe('GET /stats/health', () => {
  it('returns 200 with status up', async () => {
    const res = await request(app).get('/stats/health');
    expect(res.status).toBe(200);
    expect(res.body.payload).toEqual({ status: 'up' });
  });

  it('health response conforms to ApiResponse<{ status: string }>', async () => {
    const res = await request(app).get('/stats/health');
    expect(res.status).toBe(200);
    expect(typeof res.body.status).toBe('number');
    expect(typeof res.body.message).toBe('string');
    expect(res.body.payload).toEqual({ status: 'up' });
    expect(res.body.error).not.toBe(true);
  });
});

describe('GET /stats/all', () => {
  afterEach(() => jest.clearAllMocks());

  it('returns 200 with valid upstream response', async () => {
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: { cases: 1000 } });
    const res = await request(app).get('/stats/all');
    expect(res.status).toBe(200);
    expect(res.body.payload).toBeDefined();
  });

  it('returns 502 when upstream emits a non-timeout error', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('upstream down'));
    const res = await request(app).get('/stats/all');
    expect(res.status).toBe(502);
    expect(res.body.status).toBe(502);
  });

  it('returns 504 when upstream times out', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('Upstream timeout'));
    const res = await request(app).get('/stats/all');
    expect(res.status).toBe(504);
    expect(res.body.status).toBe(504);
  });
});

describe('GET /stats/country', () => {
  afterEach(() => jest.clearAllMocks());

  it('returns 502 on upstream error', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('upstream down'));
    const res = await request(app).get('/stats/country');
    expect(res.status).toBe(502);
    expect(res.body.status).toBe(502);
  });

  it('returns 504 when upstream times out', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('Upstream timeout'));
    const res = await request(app).get('/stats/country');
    expect(res.status).toBe(504);
    expect(res.body.status).toBe(504);
  });

  it('returns 502 when upstream body is not an array', async () => {
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: { message: 'not an array' } });
    const res = await request(app).get('/stats/country');
    expect(res.status).toBe(502);
    expect(res.body.status).toBe(502);
  });
});

describe('GET /stats/historical', () => {
  afterEach(() => jest.clearAllMocks());

  it('returns 502 on upstream error', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('upstream down'));
    const res = await request(app).get('/stats/historical?country=us&days=7');
    expect(res.status).toBe(502);
    expect(res.body.status).toBe(502);
  });

  it('returns 504 when upstream times out', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('Upstream timeout'));
    const res = await request(app).get('/stats/historical?country=us&days=7');
    expect(res.status).toBe(504);
    expect(res.body.status).toBe(504);
  });

  it('returns 502 when upstream body is not an array', async () => {
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: { message: 'not an array' } });
    const res = await request(app).get('/stats/historical?country=us&days=7');
    expect(res.status).toBe(502);
    expect(res.body.status).toBe(502);
  });
});

describe('GET /stats/historical - input validation', () => {
  it('returns 400 for invalid country', async () => {
    const res = await request(app).get('/stats/historical?country=US%2Fadmin&days=7');
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });

  it('returns 400 for invalid days', async () => {
    const res = await request(app).get('/stats/historical?country=US&days=abc');
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });
});

describe('GET /stats/continents', () => {
  afterEach(() => jest.clearAllMocks());

  it('returns 502 on upstream error', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('upstream down'));
    const res = await request(app).get('/stats/continents');
    expect(res.status).toBe(502);
    expect(res.body.status).toBe(502);
  });

  it('returns 504 when upstream times out', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('Upstream timeout'));
    const res = await request(app).get('/stats/continents');
    expect(res.status).toBe(504);
    expect(res.body.status).toBe(504);
  });

  it('returns 502 when upstream body is not an array', async () => {
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: { message: 'not an array' } });
    const res = await request(app).get('/stats/continents');
    expect(res.status).toBe(502);
    expect(res.body.status).toBe(502);
  });
});
