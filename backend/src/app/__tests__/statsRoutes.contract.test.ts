import request from 'supertest';
import express from 'express';
import nock from 'nock';

import statsRouter from '../routes/stats/statsRoutes';

import allFixture from './fixtures/disease-sh-all.json';
import countriesFixture from './fixtures/disease-sh-countries.json';
import historicalFixture from './fixtures/disease-sh-historical-country.json';
import continentsFixture from './fixtures/disease-sh-continents.json';

const app = express();
app.use('/stats', statsRouter);

describe('contract: upstream shape — disease.sh', () => {
  beforeEach(() => nock.cleanAll());
  afterEach(() => nock.cleanAll());

  it('/v3/covid-19/all returns cases, deaths, recovered', async () => {
    nock('https://disease.sh').get('/v3/covid-19/all').query(true).reply(200, allFixture);
    const res = await request(app).get('/stats/all');
    expect(res.status).toBe(200);
    expect(res.body.payload).toHaveProperty('cases');
    expect(res.body.payload).toHaveProperty('deaths');
    expect(res.body.payload).toHaveProperty('recovered');
  });

  it('/v3/covid-19/countries returns array with country and cases fields', async () => {
    nock('https://disease.sh').get('/v3/covid-19/countries').query(true).reply(200, countriesFixture);
    const res = await request(app).get('/stats/country');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.payload)).toBe(true);
    expect(res.body.payload[0]).toHaveProperty('country');
    expect(res.body.payload[0]).toHaveProperty('cases');
  });

  it('/v3/covid-19/historical/:country returns array with timeline.cases', async () => {
    nock('https://disease.sh').get('/v3/covid-19/historical/us').query(true).reply(200, historicalFixture);
    const res = await request(app).get('/stats/historical?country=us&days=7');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.payload)).toBe(true);
    expect(res.body.payload[0]).toHaveProperty('timeline');
    expect(res.body.payload[0].timeline).toHaveProperty('cases');
  });

  it('/v3/covid-19/continents returns array with continent and cases fields', async () => {
    nock('https://disease.sh').get('/v3/covid-19/continents').query(true).reply(200, continentsFixture);
    const res = await request(app).get('/stats/continents');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.payload)).toBe(true);
    expect(res.body.payload[0]).toHaveProperty('continent');
    expect(res.body.payload[0]).toHaveProperty('cases');
  });
});
