import Server from './server';
import { cleanEnv, str, port, num } from 'envalid';

cleanEnv(process.env, {
  APPSETTING_NEWS_API_KEY: str({ default: '' }),
  APPSETTING_PORT: port({ default: 3000 }),
  APPSETTING_ENABLE_CORS: str({ default: 'false' }),
  APPSETTING_DEBUG: str({ default: 'false' }),
  APPSETTING_CORS_ORIGINS: str({ default: '' }),
  APPSETTING_TRUST_PROXY: str({ default: '' }),
  APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS: num({ default: 30_000 }),
});

const app = new Server();
app.listen();
