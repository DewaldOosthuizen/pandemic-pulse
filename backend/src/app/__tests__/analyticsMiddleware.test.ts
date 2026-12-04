// Tests for issue #7 - FEATURE: Replace the res.send monkey-patch in analyticsMiddleware
import request from 'supertest';
import express from 'express';

// Mock the Vercel analytics server module so track() is a jest spy. The
// middleware imports this module dynamically, and jest applies the mock to
// that dynamic import as well, so the tracker can be observed without
// depending on the overridden res.send function.
jest.mock('@vercel/analytics/server', () => ({
  track: jest.fn().mockResolvedValue(undefined),
}));

import { analyticsMiddleware } from '../middleware/analyticsMiddleware';

// Reference to the mocked track() spy from the dynamically imported module.
const analyticsServer = require('@vercel/analytics/server');
const track = analyticsServer.track;

function expectDuration(properties: Record<string, unknown>): void {
  expect(typeof properties.duration).toBe('string');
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

  it('tracks a successful res.send response exactly once with the request details', async () => {
    const app = buildApp();
    const res = await request(app).get('/success');

    expect(res.status).toBe(200);
    expect(track).toHaveBeenCalledTimes(1);
    const call = track.mock.calls[0];
    expect(call[0]).toBe('API Request');
    const properties = call[1];
    expect(properties.endpoint).toBe('/success');
    expect(properties.method).toBe('GET');
    expect(properties.statusCode).toBe('200');
    expect(properties.duration).toMatch(/^\d+$/);
    expect(Number(properties.duration)).toBeGreaterThanOrEqual(0);
  });

  it('tracks a res.json response exactly once with the request details', async () => {
    const app = buildApp();
    const res = await request(app).get('/json');

    expect(res.status).toBe(200);
    expect(track).toHaveBeenCalledTimes(1);
    const properties = track.mock.calls[0][1];
    expect(properties.endpoint).toBe('/json');
    expect(properties.method).toBe('GET');
    expect(properties.statusCode).toBe('200');
    expect(properties.duration).toMatch(/^\d+$/);
    expect(Number(properties.duration)).toBeGreaterThanOrEqual(0);
  });

  it('tracks an error response (statusCode >= 400) exactly once', async () => {
    const app = buildApp();
    const res = await request(app).get('/error');

    expect(res.status).toBe(500);
    expect(track).toHaveBeenCalledTimes(1);
    const properties = track.mock.calls[0][1];
    expect(properties.statusCode).toBe('500');
    expectDuration(properties);
  });
});
