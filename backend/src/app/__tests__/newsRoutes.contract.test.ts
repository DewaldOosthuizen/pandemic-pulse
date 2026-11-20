import request from 'supertest';
import express from 'express';
import nock from 'nock';

import newsRouter from '../routes/news/newsRoutes';

import newsFixture from './fixtures/newsapi-search.json';

const app = express();
app.use('/news', newsRouter);

describe('contract: upstream shape — newsapi.org', () => {
  beforeEach(() => nock.cleanAll());
  afterEach(() => nock.cleanAll());

  it('articles[0] has title, url, publishedAt', async () => {
    nock('https://newsapi.org').get('/v2/everything').query(true).reply(200, newsFixture);
    const res = await request(app).get('/news/search');
    expect(res.status).toBe(200);
    const article = res.body.payload.articles[0];
    expect(article).toHaveProperty('title');
    expect(article).toHaveProperty('url');
    expect(article).toHaveProperty('publishedAt');
  });
});
