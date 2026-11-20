// Tests for issue #102 - Add helmet middleware to set secure HTTP response headers

jest.mock('../routes/quotes/quoteRoutes', () => {
  const express = require('express');
  const router = express.Router();
  return {
    __esModule: true,
    default: router,
    startScheduler: jest.fn(),
    cancelScheduler: jest.fn(),
  };
});

import request from 'supertest';
import Server from '../server';

describe('Helmet security headers (issue #102)', () => {
  let app: import('express').Application;

  beforeAll(() => {
    const server = new Server();
    app = server.app;
  });

  it('sets x-content-type-options to nosniff on GET /stats/health', async () => {
    const res = await request(app).get('/stats/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('sets x-frame-options to SAMEORIGIN on GET /stats/health', async () => {
    const res = await request(app).get('/stats/health');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
  });
});
