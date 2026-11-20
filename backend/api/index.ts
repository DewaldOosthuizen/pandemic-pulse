import { cleanEnv, num, port, str } from 'envalid';
import Server from '../src/app/server';

// Vercel invokes this module per request, so validate environment here and
// export the Express app instead of binding a long-running listener.
cleanEnv(process.env, {
  APPSETTING_NEWS_API_KEY: str({ default: '' }),
  APPSETTING_PORT: port({ default: 3000 }),
  APPSETTING_ENABLE_CORS: str({ default: 'false' }),
  APPSETTING_DEBUG: str({ default: 'false' }),
  APPSETTING_CORS_ORIGINS: str({ default: '' }),
  APPSETTING_TRUST_PROXY: str({ default: '' }),
  APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS: num({ default: 30_000 }),
});

const server = new Server();

// Quote caching still works via lazy fetch on first request, but the daily
// scheduler in server.listen() is intentionally not started on Vercel.
export default server.app;
