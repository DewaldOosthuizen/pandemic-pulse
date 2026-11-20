jest.mock('../http/httpClient');

import request from 'supertest';
import express from 'express';
import { getJson } from '../http/httpClient';

import activityRouter from '../routes/activityGenerator/activityGeneratorRoutes';

const app = express();
app.use('/activity', activityRouter);

const mockGetJson = getJson as jest.MockedFunction<typeof getJson>;

describe('GET /activity/generate', () => {
  afterEach(() => jest.clearAllMocks());

  it('returns 200 with explicit participants param', async () => {
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: { activity: 'Walk', participants: 1 } });
    const res = await request(app).get('/activity/generate?participants=1');
    expect(res.status).toBe(200);
  });

  it('returns 200 when participants param is omitted (uses default)', async () => {
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: { activity: 'Walk', participants: 1 } });
    const res = await request(app).get('/activity/generate');
    expect(res.status).toBe(200);
    // Confirm upstream was called with participants=1 (the validated default)
    expect(mockGetJson).toHaveBeenCalledWith(expect.stringContaining('participants=1'));
  });

  it('calls upstream host www.boredapi.com', async () => {
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: { activity: 'Walk', participants: 1 } });
    await request(app).get('/activity/generate?participants=1');
    expect(mockGetJson).toHaveBeenCalledWith(expect.stringContaining('www.boredapi.com'));
  });

  it('returns 502 when upstream returns invalid JSON', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('JSON parse error: ...'));
    const res = await request(app).get('/activity/generate');
    expect(res.status).toBe(502);
  });

  it('returns 502 on upstream stream error', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('stream error'));
    const res = await request(app).get('/activity/generate');
    expect(res.status).toBe(502);
    expect(res.body.status).toBe(502);
  });

  it('returns 504 on upstream timeout', async () => {
    mockGetJson.mockRejectedValueOnce(new Error('Upstream timeout'));
    const res = await request(app).get('/activity/generate');
    expect(res.status).toBe(504);
    expect(res.body.status).toBe(504);
  });
});

describe('GET /activity/generate - input validation', () => {
  it('returns 400 for invalid participants', async () => {
    const res = await request(app).get('/activity/generate?participants=99');
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });

  it('returns 400 for invalid type', async () => {
    const res = await request(app).get('/activity/generate?type=unknown');
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });
});
