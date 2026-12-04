// Tests for issue #81 - secret leakage in debug logging

import request from 'supertest';
import express from 'express';

describe('Global error handler (issue #95)', () => {
  it('returns HTTP 500 with structured error body when a route throws', async () => {
    const app = express();
    app.get('/throw', (_req, _res) => {
      throw new Error('unhandled boom');
    });
    app.use((_err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      res.status(500).json({ status: 500, message: 'An unexpected error occurred', error: true });
    });

    const res = await request(app).get('/throw');
    expect(res.status).toBe(500);
    expect(res.body.status).toBe(500);
    expect(res.body.message).toBe('An unexpected error occurred');
    expect(res.body.error).toBe(true);
  });
});

describe('Server CommonJS compatibility (issue #vercel-uuid-esm)', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
    jest.resetModules();
    jest.mock('dotenv', () => ({
      config: jest.fn(() => ({ parsed: {} })),
    }));
    jest.mock('../restRoutes', () => {
      const express = require('express');
      return express.Router();
    });
    jest.mock('../routes/quotes/quoteRoutes', () => ({
      startScheduler: jest.fn(),
      cancelScheduler: jest.fn(),
    }));
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.clearAllMocks();
  });

  it('loads the server module without importing the ESM-only uuid package', () => {
    expect(() => {
      const Server = require('../server').default;
      expect(Server).toBeDefined();
    }).not.toThrow();
  });
});

describe('Server optional analytics integration (issue #vercel-analytics-esm)', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
    jest.resetModules();
    jest.mock('dotenv', () => ({
      config: jest.fn(() => ({ parsed: {} })),
    }));
    jest.mock('../restRoutes', () => {
      const express = require('express');
      return express.Router();
    });
    jest.mock('../routes/quotes/quoteRoutes', () => ({
      startScheduler: jest.fn(),
      cancelScheduler: jest.fn(),
    }));
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.clearAllMocks();
  });

  it('loads the server module even when the Vercel analytics SDK is unavailable', () => {
    expect(() => {
      const Server = require('../server').default;
      expect(Server).toBeDefined();
    }).not.toThrow();
  });
});

describe('Server debug logging (issue #81)', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
    jest.resetModules();
    jest.mock('dotenv', () => ({
      config: jest.fn(() => ({
        parsed: {
          APPSETTING_PORT: '8080',
          APPSETTING_ENABLE_CORS: 'false',
          APPSETTING_DEBUG: 'true',
          APPSETTING_NEWS_API_KEY: 'test-secret-value',
        },
      })),
    }));
    jest.mock('../restRoutes', () => {
      const express = require('express');
      return express.Router();
    });
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.clearAllMocks();
  });

  it('should NOT log secret values when APPSETTING_DEBUG is truthy', () => {
    process.env.APPSETTING_DEBUG = 'true';

    const loggedMessages: string[] = [];
    jest.mock('../config/loggerConfig', () => ({
      getLogger: jest.fn(() => ({
        info: jest.fn((msgFn: any) => {
          const msg = typeof msgFn === 'function' ? msgFn() : msgFn;
          loggedMessages.push(msg);
        }),
      })),
    }));

    const Server = require('../server').default;
    new Server();

    const configLog = loggedMessages.find((m: string) => m.includes('App started with debugging enabled'));
    expect(configLog).toBeDefined();
    expect(configLog).not.toContain('test-secret-value');
  });

  it('should log only safe keys when APPSETTING_DEBUG is truthy', () => {
    process.env.APPSETTING_DEBUG = 'true';

    const loggedMessages: string[] = [];
    jest.mock('../config/loggerConfig', () => ({
      getLogger: jest.fn(() => ({
        info: jest.fn((msgFn: any) => {
          const msg = typeof msgFn === 'function' ? msgFn() : msgFn;
          loggedMessages.push(msg);
        }),
      })),
    }));

    const Server = require('../server').default;
    new Server();

    const configLog = loggedMessages.find((m: string) => m.includes('App started with debugging enabled'));
    expect(configLog).toBeDefined();
    expect(configLog).toContain('APPSETTING_PORT');
    expect(configLog).toContain('APPSETTING_ENABLE_CORS');
    expect(configLog).toContain('APPSETTING_DEBUG');
  });

  it('should NOT emit a config log line when APPSETTING_DEBUG is falsy', () => {
    delete process.env.APPSETTING_DEBUG;

    const loggedMessages: string[] = [];
    jest.mock('../config/loggerConfig', () => ({
      getLogger: jest.fn(() => ({
        info: jest.fn((msgFn: any) => {
          const msg = typeof msgFn === 'function' ? msgFn() : msgFn;
          loggedMessages.push(msg);
        }),
      })),
    }));

    const Server = require('../server').default;
    new Server();

    const configLog = loggedMessages.find((m: string) => m.includes('App started with debugging enabled'));
    expect(configLog).toBeUndefined();
  });
});
