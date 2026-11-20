/**
 * @fileoverview Unit tests for httpClient.getJson
 */

import https from 'https';
import { EventEmitter } from 'events';
import { getJson } from '../httpClient';

jest.mock('https');

const mockedHttpsGet = https.get as jest.MockedFunction<typeof https.get>;

function buildMockResponse(statusCode: number, _body: string) {
  const res = new EventEmitter() as NodeJS.ReadableStream & { statusCode: number };
  (res as any).statusCode = statusCode;
  return res as typeof res & EventEmitter;
}

function buildMockRequest() {
  const req = new EventEmitter() as any;
  req.setTimeout = jest.fn((_ms: number, cb: () => void) => {
    req._timeoutCb = cb;
  });
  req.destroy = jest.fn((err?: Error) => {
    req.emit('error', err ?? new Error('destroyed'));
  });
  return req;
}

describe('httpClient.getJson', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('resolves with statusCode and body for a 200 response', async () => {
    const req = buildMockRequest();
    const res = buildMockResponse(200, JSON.stringify({ foo: 'bar' }));

    mockedHttpsGet.mockImplementation((_url: any, _options: any, callback: any) => {
      callback(res);
      return req;
    });

    const promise = getJson<{ foo: string }>('https://example.com', 5000);

    (res as EventEmitter).emit('data', JSON.stringify({ foo: 'bar' }));
    (res as EventEmitter).emit('end');

    const result = await promise;
    expect(result.statusCode).toBe(200);
    expect(result.body).toEqual({ foo: 'bar' });
    expect(mockedHttpsGet).toHaveBeenCalledWith(
      'https://example.com',
      expect.objectContaining({
        headers: expect.objectContaining({
          Accept: 'application/json',
          'User-Agent': 'covid19-hub-backend/1.0',
        }),
      }),
      expect.any(Function)
    );
  });

  it('rejects with Upstream HTTP 401 for a 401 response', async () => {
    const req = buildMockRequest();
    const res = buildMockResponse(401, JSON.stringify({ error: 'unauthorized' }));

    mockedHttpsGet.mockImplementation((_url: any, _options: any, callback: any) => {
      callback(res);
      return req;
    });

    const promise = getJson('https://example.com', 5000);

    (res as EventEmitter).emit('data', JSON.stringify({ error: 'unauthorized' }));
    (res as EventEmitter).emit('end');

    await expect(promise).rejects.toThrow('Upstream HTTP 401');
  });

  it('rejects with Upstream HTTP 429 for a 429 response', async () => {
    const req = buildMockRequest();
    const res = buildMockResponse(429, JSON.stringify({ error: 'rate limited' }));

    mockedHttpsGet.mockImplementation((_url: any, _options: any, callback: any) => {
      callback(res);
      return req;
    });

    const promise = getJson('https://example.com', 5000);

    (res as EventEmitter).emit('data', JSON.stringify({ error: 'rate limited' }));
    (res as EventEmitter).emit('end');

    await expect(promise).rejects.toThrow('Upstream HTTP 429');
  });

  it('rejects with Upstream HTTP 500 for a 500 response', async () => {
    const req = buildMockRequest();
    const res = buildMockResponse(500, JSON.stringify({ error: 'server error' }));

    mockedHttpsGet.mockImplementation((_url: any, _options: any, callback: any) => {
      callback(res);
      return req;
    });

    const promise = getJson('https://example.com', 5000);

    (res as EventEmitter).emit('data', JSON.stringify({ error: 'server error' }));
    (res as EventEmitter).emit('end');

    await expect(promise).rejects.toThrow('Upstream HTTP 500');
  });

  it('rejects with JSON parse error for malformed JSON', async () => {
    const req = buildMockRequest();
    const res = buildMockResponse(200, 'not-json');

    mockedHttpsGet.mockImplementation((_url: any, _options: any, callback: any) => {
      callback(res);
      return req;
    });

    const promise = getJson('https://example.com', 5000);

    (res as EventEmitter).emit('data', 'not-json');
    (res as EventEmitter).emit('end');

    await expect(promise).rejects.toThrow(/^JSON parse error:/);
  });

  it('rejects with Upstream timeout on timeout', async () => {
    const req = buildMockRequest();

    mockedHttpsGet.mockImplementation((_url: any, _options: any, _callback: any) => {
      return req;
    });

    const promise = getJson('https://example.com', 100);

    // trigger the timeout callback
    req._timeoutCb();

    await expect(promise).rejects.toThrow('Upstream timeout');
  });
});
