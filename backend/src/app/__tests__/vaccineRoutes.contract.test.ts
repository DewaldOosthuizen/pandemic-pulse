import request from 'supertest';
import express from 'express';
import nock from 'nock';

import vaccineRouter from '../routes/vaccine/vaccineRoutes';

import vaccineFixture from './fixtures/disease-sh-vaccine.json';

const app = express();
app.use('/vaccine', vaccineRouter);

describe('contract: upstream shape — disease.sh vaccine', () => {
  beforeEach(() => nock.cleanAll());
  afterEach(() => nock.cleanAll());

  it('/v3/covid-19/vaccine returns totalAdministered and fullyVaccinated', async () => {
    nock('https://disease.sh').get('/v3/covid-19/vaccine').reply(200, vaccineFixture);
    const res = await request(app).get('/vaccine/vaccines');
    expect(res.status).toBe(200);
    expect(res.body.payload).toHaveProperty('totalAdministered');
    expect(res.body.payload).toHaveProperty('fullyVaccinated');
  });
});
