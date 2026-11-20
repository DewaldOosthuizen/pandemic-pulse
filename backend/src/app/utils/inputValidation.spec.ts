import {
  validateCountry,
  validateDays,
  validateLanguage,
  validateParticipants,
  validateActivityType,
  ValidationError,
} from './inputValidation';

describe('validateCountry', () => {
  it('accepts valid 2-letter country code', () => {
    expect(validateCountry('US')).toBe('US');
  });
  it('accepts valid long country name', () => {
    expect(validateCountry('SouthAfrica')).toBe('SouthAfrica');
  });
  it('throws ValidationError for empty string', () => {
    expect(() => validateCountry('')).toThrow(ValidationError);
  });
  it('throws ValidationError for numeric input', () => {
    expect(() => validateCountry('123')).toThrow(ValidationError);
  });
  it('throws ValidationError for slash character', () => {
    expect(() => validateCountry('US/admin')).toThrow(ValidationError);
  });
  it('throws ValidationError for @ character', () => {
    expect(() => validateCountry('US@evil')).toThrow(ValidationError);
  });
  it('throws ValidationError for ? character', () => {
    expect(() => validateCountry('US?foo=bar')).toThrow(ValidationError);
  });
});

describe('validateDays', () => {
  it('accepts valid mid-range value', () => {
    expect(validateDays('30')).toBe(30);
  });
  it('accepts boundary value 1', () => {
    expect(validateDays('1')).toBe(1);
  });
  it('accepts boundary value 3650', () => {
    expect(validateDays('3650')).toBe(3650);
  });
  it('throws ValidationError for 0', () => {
    expect(() => validateDays('0')).toThrow(ValidationError);
  });
  it('throws ValidationError for negative number', () => {
    expect(() => validateDays('-5')).toThrow(ValidationError);
  });
  it('throws ValidationError for non-numeric string', () => {
    expect(() => validateDays('abc')).toThrow(ValidationError);
  });
  it('throws ValidationError for float string', () => {
    expect(() => validateDays('1.5')).toThrow(ValidationError);
  });
});

describe('validateLanguage', () => {
  it('accepts valid language code en', () => {
    expect(validateLanguage('en')).toBe('en');
  });
  it('accepts valid language code zh', () => {
    expect(validateLanguage('zh')).toBe('zh');
  });
  it('throws ValidationError for unknown code xx', () => {
    expect(() => validateLanguage('xx')).toThrow(ValidationError);
  });
  it('throws ValidationError for empty string', () => {
    expect(() => validateLanguage('')).toThrow(ValidationError);
  });
  it('normalizes EN to en (case-insensitive)', () => {
    expect(validateLanguage('EN')).toBe('en');
  });
});

describe('validateParticipants', () => {
  it('accepts 1', () => {
    expect(validateParticipants('1')).toBe(1);
  });
  it('accepts 8', () => {
    expect(validateParticipants('8')).toBe(8);
  });
  it('throws ValidationError for 0', () => {
    expect(() => validateParticipants('0')).toThrow(ValidationError);
  });
  it('throws ValidationError for 9', () => {
    expect(() => validateParticipants('9')).toThrow(ValidationError);
  });
  it('throws ValidationError for non-numeric', () => {
    expect(() => validateParticipants('abc')).toThrow(ValidationError);
  });
});

describe('validateActivityType', () => {
  it('accepts education', () => {
    expect(validateActivityType('education')).toBe('education');
  });
  it('accepts cooking', () => {
    expect(validateActivityType('cooking')).toBe('cooking');
  });
  it('throws ValidationError for unknown type', () => {
    expect(() => validateActivityType('unknown')).toThrow(ValidationError);
  });
  it('throws ValidationError for empty string', () => {
    expect(() => validateActivityType('')).toThrow(ValidationError);
  });
});
