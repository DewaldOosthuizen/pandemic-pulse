import { Store } from 'express-rate-limit';
import { getLogger } from './loggerConfig';

const log = getLogger('rateLimitStoreConfig');

const storeCache = new Map<string, Store>();

interface RedisClient {
  connect(): Promise<void>;
  sendCommand(args: string[]): Promise<unknown>;
}

interface RedisStoreConstructor {
  new (options: { sendCommand: (...args: string[]) => Promise<unknown>; prefix: string }): Store;
}

export function getRateLimitStore(limiterName: string): Store | undefined {
  const redisUrl = process.env.APPSETTING_REDIS_URL;
  if (!redisUrl) {
    log.info(() => `[${limiterName}] APPSETTING_REDIS_URL not set — using MemoryStore`);
    return undefined;
  }

  if (storeCache.has(limiterName)) {
    return storeCache.get(limiterName)!;
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createClient } = require('redis') as { createClient: (opts: { url: string }) => RedisClient };
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { RedisStore } = require('rate-limit-redis') as { RedisStore: RedisStoreConstructor };

  const client = createClient({ url: redisUrl });
  client.connect().catch((err: unknown) => {
    log.error(() => `[${limiterName}] Redis connect error: ${String(err)}`);
  });

  const store: Store = new RedisStore({
    sendCommand: (...args: string[]) => client.sendCommand(args),
    prefix: `rl:${limiterName}:`,
  });

  storeCache.set(limiterName, store);
  log.info(() => `[${limiterName}] RedisStore singleton created (url: ${redisUrl})`);
  return store;
}
