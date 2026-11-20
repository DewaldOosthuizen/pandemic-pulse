// quoteRoutes.ts has module-level state (quoteList, selectedQuote).
// We use jest.isolateModules per test to prevent state leaking between tests.

import { cancelScheduler } from '../routes/quotes/quoteRoutes';

afterAll(() => {
  cancelScheduler();
});

function makeTestContext(resolveWith?: any, rejectWith?: Error) {
  let app: any;
  let request: any;

  jest.isolateModules(() => {
    jest.mock('node-schedule', () => ({
      scheduleJob: jest.fn(),
      RecurrenceRule: jest.fn().mockImplementation(() => ({
        hour: undefined,
        minute: undefined,
      })),
    }));

    jest.mock('../http/httpClient', () => ({
      getJson: jest.fn(),
    }));

    const { getJson } = require('../http/httpClient');

    if (rejectWith) {
      (getJson as jest.Mock).mockRejectedValueOnce(rejectWith);
    } else {
      (getJson as jest.Mock).mockResolvedValueOnce({ statusCode: 200, body: resolveWith });
    }

    const express = require('express');
    const quoteRouter = require('../routes/quotes/quoteRoutes').default;
    app = express();
    app.use('/quotes', quoteRouter);
    request = require('supertest');
  });

  return { app, request };
}

function makeTestContextWithMockRef(resolveWith?: any, rejectWith?: Error) {
  let app: any;
  let request: any;
  let getJsonMock: jest.Mock;

  jest.isolateModules(() => {
    jest.mock('node-schedule', () => ({
      scheduleJob: jest.fn(),
      RecurrenceRule: jest.fn().mockImplementation(() => ({
        hour: undefined,
        minute: undefined,
      })),
    }));

    jest.mock('../http/httpClient', () => ({
      getJson: jest.fn(),
    }));

    const { getJson } = require('../http/httpClient');
    getJsonMock = getJson as jest.Mock;

    if (rejectWith) {
      getJsonMock.mockRejectedValueOnce(rejectWith);
    } else {
      getJsonMock.mockResolvedValue({ statusCode: 200, body: resolveWith });
    }

    const express = require('express');
    const quoteRouter = require('../routes/quotes/quoteRoutes').default;
    app = express();
    app.use('/quotes', quoteRouter);
    request = require('supertest');
  });

  return { app, request, getJsonMock: getJsonMock! };
}

describe('GET /quotes/inspirational-quotes', () => {
  it('returns 200 with mocked upstream results', async () => {
    const { app, request } = makeTestContext([{ q: 'Test quote', a: 'Author' }]);
    const res = await request(app).get('/quotes/inspirational-quotes');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ text: 'Test quote', author: 'Author' });
  });

  it('returns 502 when upstream rejects (invalid JSON or network error)', async () => {
    const { app, request } = makeTestContext(undefined, new Error('JSON parse error: unexpected token'));
    const res = await request(app).get('/quotes/inspirational-quotes');
    expect(res.status).toBe(502);
    expect(res.body.status).toBe(502);
  });

  it('returns 502 when upstream emits a network error', async () => {
    const { app, request } = makeTestContext(undefined, new Error('network error'));
    const res = await request(app).get('/quotes/inspirational-quotes');
    expect(res.status).toBe(502);
  });

  it('returns 200 from warm cache without re-fetching upstream', async () => {
    const { app, request, getJsonMock } = makeTestContextWithMockRef([{ q: 'Cached', a: 'X' }]);
    // First request populates cache
    await request(app).get('/quotes/inspirational-quotes');
    // Second request must NOT call getJson again
    const res = await request(app).get('/quotes/inspirational-quotes');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ text: 'Cached', author: 'X' });
    expect(getJsonMock).toHaveBeenCalledTimes(1); // only the cold-cache fetch
  });

  it('returns 200 when upstream omits the quote author', async () => {
    const { app, request } = makeTestContext([{ q: 'Anonymous wisdom' }]);
    const res = await request(app).get('/quotes/inspirational-quotes');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ text: 'Anonymous wisdom', author: 'Unknown' });
  });

  it('returns 502 when upstream body is not a quote array', async () => {
    const { app, request } = makeTestContext({ status: 'error' });
    const res = await request(app).get('/quotes/inspirational-quotes');
    expect(res.status).toBe(502);
  });

  it('scheduler callback swallows error without unhandled rejection', async () => {
    let schedulerCallback: (() => Promise<void>) | undefined;
    let unhandledRejection: any = undefined;
    const handler = (reason: any) => {
      unhandledRejection = reason;
    };
    process.on('unhandledRejection', handler);

    jest.isolateModules(async () => {
      jest.mock('node-schedule', () => ({
        scheduleJob: jest.fn((_rule: any, cb: () => Promise<void>) => {
          schedulerCallback = cb;
        }),
        RecurrenceRule: jest.fn().mockImplementation(() => ({
          hour: undefined,
          minute: undefined,
        })),
      }));

      jest.mock('../http/httpClient', () => ({
        getJson: jest.fn().mockRejectedValue(new Error('scheduler fetch failed')),
      }));

      require('../routes/quotes/quoteRoutes');
    });

    // Give isolateModules time to execute
    await new Promise((resolve) => setTimeout(resolve, 50));

    if (schedulerCallback) {
      await schedulerCallback();
    }

    // Allow microtasks to settle
    await new Promise((resolve) => setTimeout(resolve, 50));

    process.off('unhandledRejection', handler);
    expect(unhandledRejection).toBeUndefined();
  });
});
