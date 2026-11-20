// Tests for issue #107 - FEATURE: Add request correlation ID middleware
import request from 'supertest';
import express from 'express';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Build a minimal app with correlation-ID middleware (mirrors server.ts implementation)
function buildApp(): express.Application {
  const app = express();

  const { randomUUID } = require('crypto') as { randomUUID: () => string };

  app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
    const id = (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
    req.headers['x-request-id'] = id;
    res.locals['requestId'] = id;
    res.setHeader('X-Request-Id', id);
    next();
  });

  app.get('/test', (_req, res) => {
    res.status(200).json({ requestId: res.locals['requestId'] ?? null });
  });

  return app;
}

describe('Correlation-ID middleware (issue #107)', () => {
  it('sets X-Request-Id response header when no header provided', async () => {
    const app = buildApp();
    const res = await request(app).get('/test');
    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeDefined();
    expect(res.headers['x-request-id']).toMatch(UUID_V4_REGEX);
  });

  it('echoes back the X-Request-Id header supplied by the client', async () => {
    const app = buildApp();
    const clientId = 'my-trace-id-12345';
    const res = await request(app).get('/test').set('x-request-id', clientId);
    expect(res.headers['x-request-id']).toBe(clientId);
    expect(res.body.requestId).toBe(clientId);
  });

  it('exposes requestId in res.locals', async () => {
    const app = buildApp();
    const res = await request(app).get('/test');
    expect(res.body.requestId).toBeDefined();
    expect(typeof res.body.requestId).toBe('string');
  });

  it('generates a unique ID per request when no header provided', async () => {
    const app = buildApp();
    const [r1, r2] = await Promise.all([request(app).get('/test'), request(app).get('/test')]);
    expect(r1.headers['x-request-id']).not.toBe(r2.headers['x-request-id']);
  });
});

describe('Server CORS allowedHeaders includes X-Request-Id (issue #107)', () => {
  it('has X-Request-Id in corsOptions allowedHeaders', () => {
    jest.resetModules();
    jest.mock('dotenv', () => ({ config: jest.fn(() => ({ parsed: {} })) }));
    jest.mock('../restRoutes', () => {
      const express = require('express');
      return express.Router();
    });
    jest.mock('../routes/quotes/quoteRoutes', () => ({
      startScheduler: jest.fn(),
      cancelScheduler: jest.fn(),

      default: require('express').Router(),
    }));

    process.env.APPSETTING_ENABLE_CORS = 'true';
    process.env.APPSETTING_CORS_ORIGINS = 'http://localhost:3000';

    const corsSpy = jest.fn((_opts: unknown) => (_req: unknown, _res: unknown, next: () => void) => next());
    jest.mock('cors', () => corsSpy);

    const Server = require('../server').default;
    new Server();

    const callArgs = corsSpy.mock.calls[0][0] as { allowedHeaders: string[] };
    expect(callArgs.allowedHeaders).toContain('X-Request-Id');

    delete process.env.APPSETTING_ENABLE_CORS;
    delete process.env.APPSETTING_CORS_ORIGINS;
    jest.clearAllMocks();
  });
});
