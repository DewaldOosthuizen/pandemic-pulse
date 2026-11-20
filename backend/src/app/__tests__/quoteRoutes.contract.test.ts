import request from 'supertest';
import express from 'express';
import nock from 'nock';

// Mock node-schedule at module level so the scheduler does not fire real timers
// when quoteRoutes is imported below.
jest.mock('node-schedule', () => ({
  scheduleJob: jest.fn(),
  RecurrenceRule: jest.fn().mockImplementation(() => ({
    hour: undefined,
    minute: undefined,
  })),
}));

import quoteRouter, { cancelScheduler } from '../routes/quotes/quoteRoutes';
import quotesFixture from './fixtures/zenquotes-quotes.json';

const app = express();
app.use('/quotes', quoteRouter);

afterAll(() => {
  cancelScheduler();
  nock.cleanAll();
});

beforeEach(() => nock.cleanAll());
afterEach(() => nock.cleanAll());

describe('contract: upstream shape — zenquotes.io', () => {
  it('q maps to text and a maps to author', async () => {
    nock('https://zenquotes.io').get('/api/quotes').reply(200, quotesFixture);

    const res = await request(app).get('/quotes/inspirational-quotes');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('text', quotesFixture[0].q);
    expect(res.body).toHaveProperty('author', quotesFixture[0].a);
  });
});
