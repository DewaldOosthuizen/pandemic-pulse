/**
 * Tests for rateLimitStoreConfig (issue #105)
 */

describe('getRateLimitStore', () => {
  let getRateLimitStore: (limiterName: string) => unknown;
  let mockConnect: jest.Mock;
  let mockSendCommand: jest.Mock;
  let mockRedisStoreInstance: object;

  beforeEach(() => {
    jest.resetModules();

    mockConnect = jest.fn().mockResolvedValue(undefined);
    mockSendCommand = jest.fn();
    mockRedisStoreInstance = { sendCommand: mockSendCommand };

    const MockRedisStore = jest.fn().mockImplementation(() => mockRedisStoreInstance);

    jest.mock('redis', () => ({
      createClient: jest.fn().mockReturnValue({
        connect: mockConnect,
        sendCommand: mockSendCommand,
      }),
    }));

    jest.mock('rate-limit-redis', () => ({
      RedisStore: MockRedisStore,
    }));

    ({ getRateLimitStore } = require('../config/rateLimitStoreConfig'));
  });

  afterEach(() => {
    delete process.env.APPSETTING_REDIS_URL;
  });

  test('returns undefined when APPSETTING_REDIS_URL is not set', () => {
    delete process.env.APPSETTING_REDIS_URL;
    const result = getRateLimitStore('global');
    expect(result).toBeUndefined();
  });

  test('returns a Store instance when APPSETTING_REDIS_URL is set', () => {
    process.env.APPSETTING_REDIS_URL = 'redis://localhost:6379';
    const result = getRateLimitStore('global');
    expect(result).toBeDefined();
    expect(result).toBe(mockRedisStoreInstance);
  });

  test('calling getRateLimitStore("global") twice returns the same object reference (singleton)', () => {
    process.env.APPSETTING_REDIS_URL = 'redis://localhost:6379';
    const first = getRateLimitStore('global');
    const second = getRateLimitStore('global');
    expect(first).toBe(second);
  });

  test('calling getRateLimitStore("news-search") returns a distinct reference from getRateLimitStore("global")', () => {
    jest.resetModules();

    const mockConnect2 = jest.fn().mockResolvedValue(undefined);
    const mockSendCommand2 = jest.fn();

    let callCount = 0;
    const instances: object[] = [];
    const MockRedisStore2 = jest.fn().mockImplementation(() => {
      const inst = { id: callCount++ };
      instances.push(inst);
      return inst;
    });

    jest.mock('redis', () => ({
      createClient: jest.fn().mockReturnValue({
        connect: mockConnect2,
        sendCommand: mockSendCommand2,
      }),
    }));

    jest.mock('rate-limit-redis', () => ({
      RedisStore: MockRedisStore2,
    }));

    process.env.APPSETTING_REDIS_URL = 'redis://localhost:6379';
    const { getRateLimitStore: getFresh } = require('../config/rateLimitStoreConfig') as {
      getRateLimitStore: (n: string) => unknown;
    };
    const globalStore = getFresh('global');
    const newsSearchStore = getFresh('news-search');
    expect(globalStore).not.toBe(newsSearchStore);
  });

  test('client.connect() is invoked exactly once per limiter name regardless of call count', () => {
    process.env.APPSETTING_REDIS_URL = 'redis://localhost:6379';
    getRateLimitStore('global');
    getRateLimitStore('global');
    getRateLimitStore('global');
    expect(mockConnect).toHaveBeenCalledTimes(1);
  });
});
