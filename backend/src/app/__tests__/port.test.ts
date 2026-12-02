// Tests for the shared port resolver (issue #8). This module centralizes the
// HTTP listen port contract that was previously duplicated between
// backend/src/app/app.ts (envalid default 3000), backend/api/index.ts (3000)
// and the hard-coded 8080 fallback in backend/src/app/server.ts.

import { getPort, PORT_DEFAULT } from '../port';

describe('getPort()', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('returns the default port 3000 when APPSETTING_PORT is unset', () => {
    expect(getPort()).toBe(PORT_DEFAULT);
  });

  it('returns the configured port when APPSETTING_PORT is set', () => {
    process.env.APPSETTING_PORT = '9000';
    expect(getPort()).toBe(9000);
  });

  it('returns the default port when APPSETTING_PORT is an empty string', () => {
    process.env.APPSETTING_PORT = '';
    expect(getPort()).toBe(PORT_DEFAULT);
  });

  it('throws an error when APPSETTING_PORT is not a number', () => {
    process.env.APPSETTING_PORT = 'not-a-number';
    expect(() => getPort()).toThrow();
  });

  it('throws an error when APPSETTING_PORT is outside the valid port range', () => {
    process.env.APPSETTING_PORT = '70000';
    expect(() => getPort()).toThrow();
  });
});
