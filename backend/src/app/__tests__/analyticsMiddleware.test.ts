// Tests for issue #7 - FEATURE: Replace the res.send monkey-patch in analyticsMiddleware
import request from 'supertest';
import cors from 'cors';
import express from 'express';
import { track } from '@vercel/analytics/server';

// Mock the Vercel analytics server module so track() is a jest spy. The
// middleware imports this module dynamically, and jest applies the mock to
// that dynamic import as well, so the tracker can be observed without
// depending on an overridden res.send function.
jest.mock('@vercel/analytics/server', () => ({
  track: jest.fn().mockResolvedValue(undefined),
}));

import { analyticsMiddleware, isAnalyticsServerModule } from '../middleware/analyticsMiddleware';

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

async function flushPromises(): Promise<void> {
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
}

describe('Analytics middleware (issue #7)', () => {
  beforeEach(() => {
    trackMock.mockReset();
    trackMock.mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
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

  it('does not count CORS preflight requests as API requests', async () => {
    const app = express();
    app.use(analyticsMiddleware);
    app.use(cors({ origin: 'http://example.com', methods: ['GET', 'POST'], allowedHeaders: ['Content-Type'] }));
    app.get('/cors', (_req: express.Request, res: express.Response) => {
      res.status(200).json({ ok: true });
    });

    const preflight = await request(app)
      .options('/cors')
      .set('Origin', 'http://example.com')
      .set('Access-Control-Request-Method', 'GET');

    expect(preflight.status).toBe(204);
    expect(trackMock).not.toHaveBeenCalled();

    // A real cross-origin request with the same Origin still counts.
    const actual = await request(app).get('/cors').set('Origin', 'http://example.com');

    expect(actual.status).toBe(200);
    expectTrackedRequest('/cors', 'GET', '200');
  });

  it('tracks an error response (statusCode >= 400) exactly once with the request details', async () => {
    const app = buildApp();
    const res = await request(app).get('/error');

    expect(res.status).toBe(500);
    expectTrackedRequest('/error', 'GET', '500');
  });

  it('still completes the request and warns when track() rejects', async () => {
    const consoleLog = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    trackMock.mockRejectedValueOnce(new Error('track failure'));

    const app = buildApp();
    const res = await request(app).get('/success');

    expect(res.status).toBe(200);
    expect(res.text).toBe('ok');
    expectTrackedRequest('/success', 'GET', '200');

    await flushPromises();

    expect(consoleLog).toHaveBeenCalledWith(expect.stringContaining('Failed to track analytics: Error: track failure'));
  });

  it('still completes the request and warns when track() throws synchronously', async () => {
    const consoleLog = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    trackMock.mockImplementation(() => {
      throw new Error('track boom');
    });

    const app = buildApp();
    const res = await request(app).get('/success');

    expect(res.status).toBe(200);
    expect(res.text).toBe('ok');
    expect(trackMock).toHaveBeenCalledTimes(1);

    await flushPromises();

    expect(consoleLog).toHaveBeenCalledWith(
      expect.stringContaining('Unexpected analytics bootstrap failure: Error: track boom')
    );
  });
});

describe('isAnalyticsServerModule', () => {
  it.each([null, undefined, 42, 'module', true, []])(
    'rejects a module that is not an object or has no callable track: %p',
    (value) => {
      expect(isAnalyticsServerModule(value)).toBe(false);
    }
  );

  it('accepts a module exporting a callable track', () => {
    expect(isAnalyticsServerModule({ track: jest.fn() })).toBe(true);
  });

  it('rejects an object whose track export is not callable', () => {
    expect(isAnalyticsServerModule({ track: 'track' })).toBe(false);
  });

  it('rejects a function export even when it exposes a callable track', () => {
    const trackSpy = jest.fn();
    expect(isAnalyticsServerModule(Object.assign(() => undefined, { track: trackSpy }))).toBe(false);
  });
});

describe('Analytics middleware (issue #7) without a track() export', () => {
  function loadIsolatedAnalytics(factory: () => unknown): typeof import('../middleware/analyticsMiddleware') {
    jest.resetModules();
    jest.doMock('@vercel/analytics/server', factory);
    return require('../middleware/analyticsMiddleware') as typeof import('../middleware/analyticsMiddleware');
  }

  function buildAppWith(middleware: express.RequestHandler): express.Application {
    const app = express();
    app.use(middleware);

    app.get('/ok', (_req: express.Request, res: express.Response) => {
      res.status(200).send('ok');
    });

    return app;
  }

  /**
   * Drives one request through a freshly loaded middleware instance and asserts
   * it completed and logged the expected warning. The factory runs in a fresh
   * module registry, so the top-level trackMock is bound to the old registry
   * and cannot prove the fresh middleware did not track; these tests therefore
   * assert the disabled-path warning (and, for the no-track fixture, the
   * module shape).
   */
  async function runWithoutTrack(factory: () => unknown, expectedLogFragment: string): Promise<void> {
    const consoleLog = jest.spyOn(console, 'log').mockImplementation(() => undefined);

    try {
      const isolatedMiddleware = loadIsolatedAnalytics(factory);
      const res = await request(buildAppWith(isolatedMiddleware.analyticsMiddleware)).get('/ok');

      expect(res.status).toBe(200);
      expect(res.text).toBe('ok');

      await flushPromises();

      expect(consoleLog).toHaveBeenCalledWith(expect.stringContaining(expectedLogFragment));
    } finally {
      consoleLog.mockRestore();
    }
  }

  it('disables analytics when the analytics module has no track() export', async () => {
    await runWithoutTrack(() => ({}), 'Vercel analytics module loaded without a track() export');

    // The factory exports no tracker, so there is no fresh track spy to assert
    // on; verify the fixture shape instead of the stale top-level spy.
    const freshModule = jest.requireMock('@vercel/analytics/server') as { track?: unknown };
    expect(freshModule.track).toBeUndefined();
  });

  it('disables analytics when the analytics module export is not an object', async () => {
    await runWithoutTrack(() => () => undefined, 'Vercel analytics module loaded without a track() export');
  });

  it('still completes the request when the analytics SDK fails to load', async () => {
    await runWithoutTrack(() => {
      throw new Error('sdk boom');
    }, 'Vercel analytics SDK unavailable');
  });
});
