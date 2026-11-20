import { ResourceHandler } from '../resource-response-handling/resourceResponseHandler';

describe('ResourceHandler', () => {
  describe('returnSuccess', () => {
    it('returns status 200 with message and payload', () => {
      const payload = JSON.parse('{"key":"value"}');
      const result = ResourceHandler.returnSuccess('ok', payload);
      expect(result.status).toBe(200);
      expect(result.message).toBe('ok');
      expect(result.payload).toEqual({ key: 'value' });
    });

    it('does not include error:true on success', () => {
      const result = ResourceHandler.returnSuccess<{ key: string }>('ok', { key: 'value' });
      expect((result as any).error).not.toBe(true);
    });
  });

  describe('returnError', () => {
    it('defaults to status 500 when no httpStatus is provided', () => {
      const result = ResourceHandler.returnError('fail', new Error('boom'));
      expect(result.status).toBe(500);
      expect(result.message).toBe('fail');
      expect((result as any).payload).toBeUndefined();
    });

    it('includes error:true in the returned object', () => {
      const result = ResourceHandler.returnError('fail', new Error('boom'));
      expect(result.error).toBe(true);
    });

    it('reflects httpStatus in the body when explicitly provided', () => {
      const result = ResourceHandler.returnError('bad input', null, 400);
      expect(result.status).toBe(400);
      expect(result.message).toBe('bad input');
      expect(result.error).toBe(true);
    });

    it('reflects 502 in the body when httpStatus is 502', () => {
      const result = ResourceHandler.returnError('gateway error', new Error('oops'), 502);
      expect(result.status).toBe(502);
      expect(result.error).toBe(true);
    });

    it('reflects 504 in the body when httpStatus is 504', () => {
      const result = ResourceHandler.returnError('timeout', new Error('t'), 504);
      expect(result.status).toBe(504);
      expect(result.error).toBe(true);
    });
  });
});
