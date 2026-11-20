import request from 'supertest';
import express from 'express';
import nock from 'nock';

import activityRouter from '../routes/activityGenerator/activityGeneratorRoutes';

import activityFixture from './fixtures/boredapi-activity.json';

const app = express();
app.use('/activity', activityRouter);

describe('contract: upstream shape — boredapi.com', () => {
  beforeEach(() => nock.cleanAll());
  afterEach(() => nock.cleanAll());

  it('payload has activity and participants', async () => {
    nock('https://www.boredapi.com').get('/api/activity').query(true).reply(200, activityFixture);
    const res = await request(app).get('/activity/generate');
    expect(res.status).toBe(200);
    expect(res.body.payload).toHaveProperty('activity');
    expect(res.body.payload).toHaveProperty('participants');
  });
});
