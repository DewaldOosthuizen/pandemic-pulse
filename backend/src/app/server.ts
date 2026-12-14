import cors from 'cors';
import dotenv, { DotenvConfigOutput } from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { randomUUID } from 'crypto';
import { getLogger } from './config/loggerConfig';
import { getRateLimitStore } from './config/rateLimitStoreConfig';
import { ApiResponse } from './types/apiResponse';
import { getPort } from './port';
import routes from './restRoutes';
import { startScheduler, cancelScheduler } from './routes/quotes/quoteRoutes';
import { analyticsMiddleware } from './middleware/analyticsMiddleware';

const log = getLogger('server.ts');

const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  store: getRateLimitStore('global'),
});

type TrustProxySetting = boolean | number | string | string[];

function resolveTrustProxySetting(): TrustProxySetting {
  const configuredValue = process.env.APPSETTING_TRUST_PROXY?.trim();
  if (configuredValue) {
    const normalized = configuredValue.toLowerCase();

    if (process.env.VERCEL && normalized === 'false') {
      log.warn(
        () => 'APPSETTING_TRUST_PROXY=false is invalid on Vercel; forcing trust proxy = 1 to match forwarded headers'
      );
      return 1;
    }

    if (normalized === 'true') {
      return true;
    }
    if (normalized === 'false') {
      return false;
    }
    if (/^\d+$/.test(configuredValue)) {
      return Number(configuredValue);
    }
    if (configuredValue.includes(',')) {
      return configuredValue
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean);
    }
    return configuredValue;
  }

  if (process.env.VERCEL) {
    return 1;
  }

  return false;
}

class Server {
  public app: express.Application;
  private readonly routes = routes;
  private readonly config: DotenvConfigOutput;

  constructor() {
    this.config = dotenv.config();

    if (process.env.APPSETTING_DEBUG) {
      // SAFE_KEYS allowlist: only non-sensitive config keys may be logged here.
      // Secrets (API keys, passwords, tokens) must NEVER be added to this list.
      const SAFE_KEYS = ['APPSETTING_PORT', 'APPSETTING_ENABLE_CORS', 'APPSETTING_DEBUG'];
      const safeConfig = Object.fromEntries(
        Object.entries(this.config.parsed ?? {}).filter(([k]) => SAFE_KEYS.includes(k))
      );
      log.info(() => `App started with debugging enabled: ${JSON.stringify(safeConfig)}`);
    }

    this.app = express();
    this.initializeMiddleware();
    this.registerRoutes();
  }

  public listen(): void {
    const port = getPort();
    const httpServer = this.app.listen(port, () => {
      log.info(() => `App listening on the port ${port}`);
      startScheduler();
      log.info(() => 'Quote scheduler started');
    });

    process.on('SIGTERM', () => {
      log.info(() => 'SIGTERM received — shutting down gracefully');
      cancelScheduler();
      httpServer.close(() => {
        log.info(() => 'HTTP server closed');
        process.exit(0);
      });
    });
  }

  private initializeMiddleware(): void {
    log.info(() => 'Initializing middleware...');
    const trustProxy = resolveTrustProxySetting();
    this.app.set('trust proxy', trustProxy);
    log.info(() => `Express trust proxy configured as: ${JSON.stringify(trustProxy)}`);
    this.app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
      const id = (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
      req.headers['x-request-id'] = id;
      res.locals['requestId'] = id;
      res.setHeader('X-Request-Id', id);
      next();
    });
    this.app.use(helmet());
    log.info(() => 'Helmet security headers registered');
    // Analytics must be registered before the body parsers: body-parser answers a
    // malformed JSON/form body by calling next(err) with a 400, which would skip a
    // middleware mounted after it and leave that response untracked.
    log.info(() => 'Vercel Analytics middleware registered');
    this.app.use(analyticsMiddleware);
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: false }));
    log.info(() => 'Global rate limiter registered (30 req/IP/60s)');
    this.app.use(globalLimiter);

    if (process.env.APPSETTING_ENABLE_CORS === 'true') {
      log.info(() => 'Enabling CORS...');
      const PREFLIGHT_MAX_AGE_SECONDS = 10 * 60; // 10 minutes
      const corsOptions: cors.CorsOptions = {
        origin: process.env.APPSETTING_CORS_ORIGINS
          ? process.env.APPSETTING_CORS_ORIGINS.split(',').map((o) => o.trim())
          : false, // deny all cross-origin requests when origins not configured
        methods: ['GET', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Request-Id'],
        credentials: false,
        maxAge: PREFLIGHT_MAX_AGE_SECONDS,
      };

      // Handle preflight automatically
      this.app.use(cors(corsOptions));
      this.app.options(/.*/, cors(corsOptions));
    }
  }

  private registerRoutes(): void {
    log.info(() => 'Registering routes...');
    this.app.use(this.routes);
    // Global 4-arg Express error handler — _next is required by Express signature
    this.app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      const requestId = (res.locals['requestId'] as string | undefined) ?? 'unknown';
      const message = err instanceof Error ? err.message : String(err);
      log.error(() => `[${requestId}] Unhandled error: ${message}`);
      const body: ApiResponse<never> = { status: 500, message: 'An unexpected error occurred', error: true };
      res.status(500).json(body);
    });
  }
}

export default Server;
