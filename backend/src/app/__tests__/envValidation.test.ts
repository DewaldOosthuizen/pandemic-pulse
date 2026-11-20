// Tests for issue #106 - Validate APPSETTING_CORS_ORIGINS and APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS
import { cleanEnv, str, port, num } from 'envalid';

const SCHEMA = {
  APPSETTING_NEWS_API_KEY: str({ default: '' }),
  APPSETTING_PORT: port({ default: 3000 }),
  APPSETTING_ENABLE_CORS: str({ default: 'false' }),
  APPSETTING_DEBUG: str({ default: 'false' }),
  APPSETTING_CORS_ORIGINS: str({ default: '' }),
  APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS: num({ default: 30_000 }),
};

describe('Environment variable validation (issue #106)', () => {
  it('should throw a validation error when APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS is non-numeric', () => {
    expect(() =>
      cleanEnv({ APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS: 'abc' }, SCHEMA, {
        reporter: ({ errors }) => {
          if (Object.keys(errors).length > 0) throw new Error(JSON.stringify(Object.keys(errors)));
        },
      })
    ).toThrow(/APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS/i);
  });

  it('should start successfully when APPSETTING_CORS_ORIGINS is omitted (defaults to empty string)', () => {
    const env = cleanEnv({}, SCHEMA);
    expect(env.APPSETTING_CORS_ORIGINS).toBe('');
    expect(env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS).toBe(30_000);
  });

  it('should accept a valid numeric APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS', () => {
    const env = cleanEnv({ APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS: '5000' }, SCHEMA);
    expect(env.APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS).toBe(5000);
  });

  it('should accept a non-empty APPSETTING_CORS_ORIGINS value', () => {
    const env = cleanEnv({ APPSETTING_CORS_ORIGINS: 'https://app.example.com,https://admin.example.com' }, SCHEMA);
    expect(env.APPSETTING_CORS_ORIGINS).toBe('https://app.example.com,https://admin.example.com');
  });
});
