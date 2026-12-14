// Tests for issue #7 - FEATURE: Replace the res.send monkey-patch in analyticsMiddleware
import request from 'supertest';
import cors from 'cors';
import express from 'express';
import { track } from '@vercel/analytics/server';
import Server from '../server';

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

  it('tracks a non-OPTIONS request that carries a preflight header', async () => {
    const app = express();
    app.use(analyticsMiddleware);
    app.use(cors({ origin: 'http://example.com', methods: ['GET', 'POST'], allowedHeaders: ['Content-Type'] }));
    app.post('/cors-body', (_req: express.Request, res: express.Response) => {
      res.status(201).json({ ok: true });
    });

    // The header alone is client-supplied; only an OPTIONS preflight may be
    // skipped, so this normal request must still be counted.
    const res = await request(app)
      .post('/cors-body')
      .set('Origin', 'http://example.com')
      .set('Access-Control-Request-Method', 'POST')
      .set('Content-Type', 'application/json')
      .send({ ok: true });

    expect(res.status).toBe(201);
    expectTrackedRequest('/cors-body', 'POST', '201');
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
      expect.stringContaining('Unexpected analytics tracking failure: Error: track boom')
    );
  });

  it('tracks a 400 from a malformed JSON body when analytics is registered before the body parsers', async () => {
    // Mirrors server.ts: analyticsMiddleware must run before express.json(), because
    // body-parser calls next(err) with a 400 for a malformed body and a middleware
    // mounted after it would never observe the response finish.
    const app = express();
    app.use(analyticsMiddleware);
    app.use(express.json());
    app.post('/json-body', (_req: express.Request, res: express.Response) => {
      res.status(200).json({ ok: true });
    });

    const res = await request(app).post('/json-body').set('Content-Type', 'application/json').send('{ not json');

    expect(res.status).toBe(400);
    expectTrackedRequest('/json-body', 'POST', '400');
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

interface IsolatedAnalytics {
  middleware: typeof import('../middleware/analyticsMiddleware');
  freshModule: unknown;
}

function loadIsolatedAnalytics(factory: () => unknown): IsolatedAnalytics {
  jest.resetModules();
  jest.doMock('@vercel/analytics/server', factory);
  const middleware = require('../middleware/analyticsMiddleware') as typeof import('../middleware/analyticsMiddleware');

  let freshModule: unknown;
  try {
    freshModule = jest.requireMock('@vercel/analytics/server');
  } catch {
    // The factory threw while the middleware loaded the SDK, so there is no
    // module shape to inspect; the warning log is the observable evidence.
    freshModule = undefined;
  }

  return { middleware, freshModule };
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
 * it completed and logged the expected warning. The optional assertion receives
 * the fresh module shape from the isolated registry, so tests can inspect the
 * tracker the fresh instance would use instead of the stale top-level trackMock.
 */
async function runWithoutTrack(
  factory: () => unknown,
  expectedLogFragment: string,
  assertFreshModule?: (freshModule: unknown) => void
): Promise<void> {
  const consoleLog = jest.spyOn(console, 'log').mockImplementation(() => undefined);

  try {
    const isolated = loadIsolatedAnalytics(factory);

    if (assertFreshModule) {
      assertFreshModule(isolated.freshModule);
    }

    const res = await request(buildAppWith(isolated.middleware.analyticsMiddleware)).get('/ok');

    expect(res.status).toBe(200);
    expect(res.text).toBe('ok');

    await flushPromises();

    expect(consoleLog).toHaveBeenCalledWith(expect.stringContaining(expectedLogFragment));
  } finally {
    consoleLog.mockRestore();
  }
}

describe('Analytics middleware (issue #7) without a track() export', () => {
  it('disables analytics when the analytics module has no track() export', async () => {
    await runWithoutTrack(
      () => ({}),
      'Vercel analytics module loaded without a track() export',
      (freshModule) => {
        expect((freshModule as { track?: unknown }).track).toBeUndefined();
      }
    );
  });

  it('disables analytics when the analytics module export is not an object', async () => {
    // The fixture exports a function with no track property, so the disabled-path
    // warning is the observable evidence; the unit tests above cover a function
    // export that does carry a callable track and must still be rejected.
    await runWithoutTrack(() => () => undefined, 'Vercel analytics module loaded without a track() export');
  });

  it('still completes the request when the analytics SDK fails to load', async () => {
    await runWithoutTrack(() => {
      throw new Error('sdk boom');
    }, 'Vercel analytics SDK unavailable');
  });
});

describe('Analytics middleware (issue #7) with an isolated track() export', () => {
  it('tracks through the freshly loaded middleware instance', async () => {
    const freshTrack = jest.fn().mockResolvedValue(undefined);
    const isolated = loadIsolatedAnalytics(() => ({ track: freshTrack }));

    const res = await request(buildAppWith(isolated.middleware.analyticsMiddleware)).get('/ok');

    expect(res.status).toBe(200);
    expect(res.text).toBe('ok');

    await flushPromises();

    // Assert on the factory spy from the fresh module registry: this fails if
    // the middleware falls back to the stale top-level instance.
    expect(freshTrack).toHaveBeenCalledTimes(1);
    expect(freshTrack).toHaveBeenCalledWith(
      'API Request',
      expect.objectContaining({ endpoint: '/ok', method: 'GET', statusCode: '200' })
    );
  });
});

describe('Analytics middleware in the real Server (issue #7)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('tracks a body-parser 400 when analytics is registered before the body parsers', async () => {
    const server = new Server();

    const res = await request(server.app).post('/json-body').set('Content-Type', 'application/json').send('{ not json');

    expect(res.status).toBeGreaterThanOrEqual(400);

    // server.ts mounts analyticsMiddleware before express.json(), so the
    // 'finish' listener must fire for the error response. The global error
    // handler rewrites the body-parser 400 to a 500; assert the tracked status
    // matches the terminal response so this test does not depend on that rewrite.
    expect(trackMock).toHaveBeenCalledTimes(1);
    const [eventName, properties] = trackMock.mock.calls[0];
    expect(eventName).toBe('API Request');
    expect(properties.endpoint).toBe('/json-body');
    expect(properties.method).toBe('POST');
    expect(properties.statusCode).toBe(String(res.status));
    expect(Number(properties.duration)).toBeGreaterThanOrEqual(0);
  });
});

describe('Analytics middleware (issue #7) import timing', () => {
  it('starts the SDK import before the response finishes on a cold start', async () => {
    jest.resetModules();

    const importStarted = jest.fn();
    const track = jest.fn().mockResolvedValue(undefined);
    jest.doMock('@vercel/analytics/server', () => {
      importStarted();
      return { track };
    });

    const { analyticsMiddleware: freshMiddleware } =
      require('../middleware/analyticsMiddleware') as typeof import('../middleware/analyticsMiddleware');

    // Drive the middleware against a response that is never finished: the SDK
    // import must already have started while the middleware ran. The previous
    // implementation began the import inside the 'finish' listener, so it would
    // not observe an import here and a fast cold-start response could lose it.
    const res = {
      statusCode: 200,
      once: (_event: string, _listener: () => void): void => undefined,
    } as unknown as express.Response;
    const next = jest.fn();

    freshMiddleware({ method: 'GET', path: '/direct', headers: {} } as express.Request, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    await flushPromises();

    expect(importStarted).toHaveBeenCalledTimes(1);
  });
});
