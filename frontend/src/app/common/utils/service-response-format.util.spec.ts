import { TestBed } from '@angular/core/testing';

import {
  buildActivityErrorMessage,
  buildVaccineErrorMessage,
  serializeApiResponse,
} from './service-response-format.util';

describe('service-response-format util', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('serializeApiResponse returns JSON for serializable values', () => {
    expect(serializeApiResponse({ status: 500, message: 'boom' })).toBe(
      '{"status":500,"message":"boom"}',
    );
  });

  it('serializeApiResponse falls back to String for circular values', () => {
    const circular: { self?: unknown } = {};
    circular.self = circular;

    expect(serializeApiResponse(circular)).toBe('[object Object]');
  });

  it('buildActivityErrorMessage prefixes serialized payload', () => {
    expect(buildActivityErrorMessage({ error: true })).toBe(
      'Failed to generate activity: {"error":true}',
    );
  });

  it('buildVaccineErrorMessage prefixes serialized payload', () => {
    expect(buildVaccineErrorMessage({ error: true })).toBe(
      'Failed to get vaccine details: {"error":true}',
    );
  });
});
