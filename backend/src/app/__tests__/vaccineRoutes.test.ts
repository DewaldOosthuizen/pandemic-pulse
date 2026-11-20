jest.mock('../http/httpClient');

import request from 'supertest';
import express from 'express';
import { getJson } from '../http/httpClient';

import vaccineRouter from '../routes/vaccine/vaccineRoutes';

const app = express();
app.use('/vaccine', vaccineRouter);

const mockGetJson = getJson as jest.MockedFunction<typeof getJson>;

describe('GET /vaccine/vaccines', () => {
  afterEach(() => jest.clearAllMocks());

  it('returns 200 with valid upstream JSON mock', async () => {
    const payload = [{ vaccine: 'Pfizer', approved: true }];
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const res = await request(app).get('/vaccine/vaccines');
    expect(res.status).toBe(200);
    expect(res.body.payload).toBeDefined();
  });

  it('returns 502 when upstream emits a non-timeout error', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('connection refused'));
    const res = await request(app).get('/vaccine/vaccines');
    expect(res.status).toBe(502);
    expect(res.body.status).toBe(502);
  });

  it('returns 504 when upstream request stalls past timeout', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('Upstream timeout'));
    const res = await request(app).get('/vaccine/vaccines');
    expect(res.status).toBe(504);
    expect(res.body.status).toBe(504);
  });

  it('returns 502 when upstream returns invalid JSON (JSON parse error)', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('JSON parse error: ...'));
    const res = await request(app).get('/vaccine/vaccines');
    expect(res.status).toBe(502);
  });
});
