import { ResourceHandler } from './resourceResponseHandler';

// Mock logger - use module-level vars initialized before jest.mock hoisting
let mockLogError: jest.Mock;
let mockLogInfo: jest.Mock;

jest.mock('../config/loggerConfig', () => ({
  getLogger: () => ({
    error: (...args: any[]) => mockLogError(...args),
    info: (...args: any[]) => mockLogInfo(...args),
  }),
}));

describe('ResourceHandler', () => {
  beforeEach(() => {
    mockLogError = jest.fn();
    mockLogInfo = jest.fn();
    delete process.env.APPSETTING_DEBUG;
  });

  describe('returnError', () => {
    it('logs full apiMessage detail when APPSETTING_DEBUG is set', () => {
      process.env.APPSETTING_DEBUG = 'true';
      const error = new Error('some error');
      ResourceHandler.returnError('test-api', error);
      expect(mockLogError).toHaveBeenCalledTimes(1);
      const msgFn = mockLogError.mock.calls[0][0];
      expect(typeof msgFn).toBe('function');
      expect(msgFn()).toContain('test-api');
    });

    it('logs generic message (no apiMessage) when APPSETTING_DEBUG is unset', () => {
      const error = new Error('some error');
      ResourceHandler.returnError('test-api', error);
      expect(mockLogError).toHaveBeenCalledTimes(1);
      const msgFn = mockLogError.mock.calls[0][0];
      expect(typeof msgFn).toBe('function');
      expect(msgFn()).not.toContain('test-api');
    });
  });

  describe('returnSuccess', () => {
    it('calls log.info (not log.error) with full payload when APPSETTING_DEBUG is set', () => {
      process.env.APPSETTING_DEBUG = 'true';
      ResourceHandler.returnSuccess('success-api', { data: 1 } as any);
      expect(mockLogError).not.toHaveBeenCalled();
      expect(mockLogInfo).toHaveBeenCalledTimes(1);
      const msgFn = mockLogInfo.mock.calls[0][0];
      expect(msgFn()).toContain('success-api');
    });

    it('calls log.info with brief message when APPSETTING_DEBUG is unset', () => {
      ResourceHandler.returnSuccess('success-api', { data: 1 } as any);
      expect(mockLogError).not.toHaveBeenCalled();
      expect(mockLogInfo).toHaveBeenCalledTimes(1);
      const msgFn = mockLogInfo.mock.calls[0][0];
      expect(msgFn()).toContain('success-api');
    });
  });
});
