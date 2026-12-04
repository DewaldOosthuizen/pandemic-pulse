jest.mock('https');

import * as https from 'https';
import { EventEmitter } from 'events';
import { getJson } from '../http/httpClient';

function makeHttpsMock(
  opts: {
    statusCode?: number;
    dataChunks?: string[];
    resError?: Error;
    reqError?: Error;
    timeoutFires?: boolean;
  } = {}
) {
  const mockReq = new EventEmitter() as any;
  mockReq.setTimeout = jest.fn((_ms: number, cb: () => void) => {
    if (opts.timeoutFires) {
      process.nextTick(cb);
    }
  });
  mockReq.destroy = jest.fn((err?: Error) => {
    if (err) {
      process.nextTick(() => mockReq.emit('error', err));
    }
  });

  const mockRes = new EventEmitter() as any;
  mockRes.statusCode = opts.statusCode ?? 200;

  (https.get as jest.Mock).mockImplementationOnce((_url: any, _options: any, cb: any) => {
    process.nextTick(() => {
      if (opts.reqError) {
        mockReq.emit('error', opts.reqError);
        return;
      }
      if (!opts.timeoutFires) {
        (cb as Function)(mockRes);
        for (const chunk of opts.dataChunks ?? []) {
          mockRes.emit('data', chunk);
        }
        if (opts.resError) {
          mockRes.emit('error', opts.resError);
        } else {
          mockRes.emit('end');
        }
      }
    });
    return mockReq;
  });

  return { mockReq, mockRes };
}

describe('getJson', () => {
  afterEach(() => jest.clearAllMocks());

  it('resolves with statusCode and parsed body on successful response', async () => {
    const payload = { hello: 'world' };
    makeHttpsMock({ dataChunks: [JSON.stringify(payload)] });
    const result = await getJson('https://example.com/api');
    expect(result.statusCode).toBe(200);
    expect(result.body).toEqual(payload);
    expect(https.get).toHaveBeenCalledWith(
      'https://example.com/api',
      expect.objectContaining({
        headers: expect.objectContaining({
          Accept: 'application/json',
          'User-Agent': 'covid19-hub-backend/1.0',
        }),
      }),
      expect.any(Function)
    );
  });

  it('rejects with JSON parse error on malformed JSON', async () => {
    makeHttpsMock({ dataChunks: ['<html>not json</html>'] });
    await expect(getJson('https://example.com/api')).rejects.toThrow('JSON parse error');
  });

  it('rejects with Upstream timeout error when timeout fires', async () => {
    makeHttpsMock({ timeoutFires: true });
    await expect(getJson('https://example.com/api', 100)).rejects.toThrow('Upstream timeout');
  });

  it('rejects when req emits an error event (connection error)', async () => {
    makeHttpsMock({ reqError: new Error('connection refused') });
    await expect(getJson('https://example.com/api')).rejects.toThrow('connection refused');
  });

  it('rejects when res emits an error event (response stream error)', async () => {
    makeHttpsMock({ dataChunks: [], resError: new Error('stream reset') });
    await expect(getJson('https://example.com/api')).rejects.toThrow('stream reset');
  });

  it('passes custom timeoutMs to req.setTimeout', async () => {
    const payload = { ok: true };
    const { mockReq } = makeHttpsMock({ dataChunks: [JSON.stringify(payload)] });
    await getJson('https://example.com/api', 5000);
    expect(mockReq.setTimeout).toHaveBeenCalledWith(5000, expect.any(Function));
  });

  it('reads timeout from APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS when no explicit timeoutMs is given', async () => {
    process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS = '5000';
    const payload = { ok: true };
    const { mockReq } = makeHttpsMock({ dataChunks: [JSON.stringify(payload)] });
    await getJson('https://example.com/api');
    expect(mockReq.setTimeout).toHaveBeenCalledWith(5000, expect.any(Function));
    delete process.env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS;
  });
});
