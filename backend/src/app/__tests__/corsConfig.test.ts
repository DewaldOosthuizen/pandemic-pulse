// Tests for issue #94 - CORS wildcard fallback: default to deny, not open
import request from 'supertest';

describe('CORS configuration (issue #94)', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
    jest.resetModules();
    jest.mock('dotenv', () => ({
      config: jest.fn(() => ({ parsed: {} })),
    }));
    jest.mock('../restRoutes', () => {
      const express = require('express');
      const router = express.Router();
      router.get('/test', (_req: any, res: any) => res.json({ ok: true }));
      return router;
    });
    jest.mock('../config/loggerConfig', () => ({
      getLogger: jest.fn(() => ({
        info: jest.fn(),
        error: jest.fn(),
        warn: jest.fn(),
        debug: jest.fn(),
      })),
    }));
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.clearAllMocks();
  });

  it('should NOT set Access-Control-Allow-Origin when APPSETTING_CORS_ORIGINS is unset and APPSETTING_ENABLE_CORS=true', async () => {
    process.env.APPSETTING_ENABLE_CORS = 'true';
    delete process.env.APPSETTING_CORS_ORIGINS;

    const Server = require('../server').default;
    const server = new Server();

    const res = await request(server.app).get('/test').set('Origin', 'http://evil.example.com');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('should set Access-Control-Allow-Origin when APPSETTING_CORS_ORIGINS is configured', async () => {
    process.env.APPSETTING_ENABLE_CORS = 'true';
    process.env.APPSETTING_CORS_ORIGINS = 'http://allowed.example.com';

    const Server = require('../server').default;
    const server = new Server();

    const res = await request(server.app).get('/test').set('Origin', 'http://allowed.example.com');

    expect(res.headers['access-control-allow-origin']).toBe('http://allowed.example.com');
  });
});
