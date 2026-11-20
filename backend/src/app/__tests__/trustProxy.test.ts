import request from 'supertest';

jest.mock('../http/httpClient', () => ({
  getJson: jest.fn().mockResolvedValue({
    body: { articles: [{ title: 'Test article' }] },
  }),
}));

describe('Express trust proxy configuration', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
    jest.resetModules();
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.restoreAllMocks();
  });

  it('does not emit express-rate-limit proxy validation errors on Vercel requests', async () => {
    process.env.VERCEL = '1';
    delete process.env.APPSETTING_TRUST_PROXY;

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const Server = require('../server').default;
    const server = new Server();

    const response = await request(server.app).get('/news/search?keyword=covid').set('X-Forwarded-For', '203.0.113.10');

    expect(response.status).toBe(200);
    expect(
      consoleErrorSpy.mock.calls.some((call) =>
        call.some((value) => String(value).includes('ERR_ERL_UNEXPECTED_X_FORWARDED_FOR'))
      )
    ).toBe(false);
  });

  it('does not allow an explicit false trust-proxy override to break Vercel requests', async () => {
    process.env.VERCEL = '1';
    process.env.APPSETTING_TRUST_PROXY = 'false';

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const Server = require('../server').default;
    const server = new Server();

    const response = await request(server.app).get('/news/search?keyword=covid').set('X-Forwarded-For', '203.0.113.10');

    expect(response.status).toBe(200);
    expect(
      consoleErrorSpy.mock.calls.some((call) =>
        call.some((value) => String(value).includes('ERR_ERL_UNEXPECTED_X_FORWARDED_FOR'))
      )
    ).toBe(false);
  });
});
