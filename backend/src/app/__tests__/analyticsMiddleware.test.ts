// Tests for issue #7 - FEATURE: Replace the res.send monkey-patch in analyticsMiddleware
import request from 'supertest';
import express from 'express';
import { track } from '@vercel/analytics/server';

// Mock the Vercel analytics server module so track() is a jest spy. The
// middleware imports this module dynamically, and jest applies the mock to
// that dynamic import as well, so the tracker can be observed without
// depending on an overridden res.send function.
jest.mock('@vercel/analytics/server', () => ({
  track: jest.fn().mockResolvedValue(undefined),
}));

import { analyticsMiddleware } from '../middleware/analyticsMiddleware';

const trackMock = jest.mocked(track);

function expectTrackedRequest(endpoint: string, method: string, statusCode: string): void {
  expect(trackMock).toHaveBeenCalledTimes(1);

  const [eventName, properties] = trackMock.mock.calls[0];
  expect(eventName).toBe('API Request');
  expect(properties.endpoint).toBe(endpoint);
  expect(properties.method).toBe(method);
  expect(properties.statusCode).toBe(statusCode);
  expect(properties.duration).toMatch(/^\d+$/);
  expect(Number(properties.duration)).toBeGreaterThanOrEqual(0);
}

function buildApp(): express.Application {
  const app = express();
  app.use(analyticsMiddleware);

  app.get('/success', (_req: express.Request, res: express.Response) => {
    res.status(200).send('ok');
  });

  app.get('/json', (_req: express.Request, res: express.Response) => {
    res.json({ message: 'json' });
  });

  // Completes the response without ever calling res.send, so a retained
  // monkey-patch would emit no event for this route.
  app.get('/end', (_req: express.Request, res: express.Response) => {
    res.status(200).end('ok');
  });

  app.get('/stream', (_req: express.Request, res: express.Response) => {
    res.write('chunk');
    res.end('done');
  });

  app.get('/error', (_req: express.Request, _res: express.Response, next: express.NextFunction) => {
    next(new Error('test error'));
  });

  // Match the 4-argument Express error handler used by server.ts so the
  // /error route returns a 500 response and finishes.
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    res.status(500).json({ status: 500, message: err.message, error: true });
  });

  return app;
}

describe('Analytics middleware (issue #7)', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('tracks a res.send response exactly once with the request details', async () => {
    const app = buildApp();
    const res = await request(app).get('/success');

    expect(res.status).toBe(200);
    expectTrackedRequest('/success', 'GET', '200');
  });

  it('tracks a res.json response exactly once with the request details', async () => {
    const app = buildApp();
    const res = await request(app).get('/json');

    expect(res.status).toBe(200);
    expectTrackedRequest('/json', 'GET', '200');
  });

  it('tracks a response completed with res.end without using res.send', async () => {
    const app = buildApp();
    const res = await request(app).get('/end');

    expect(res.status).toBe(200);
    expectTrackedRequest('/end', 'GET', '200');
  });

  it('tracks a streamed response without using res.send', async () => {
    const app = buildApp();
    const res = await request(app).get('/stream');

    expect(res.status).toBe(200);
    expectTrackedRequest('/stream', 'GET', '200');
  });

  it('tracks an error response (statusCode >= 400) exactly once with the request details', async () => {
    const app = buildApp();
    const res = await request(app).get('/error');

    expect(res.status).toBe(500);
    expectTrackedRequest('/error', 'GET', '500');
  });
});
