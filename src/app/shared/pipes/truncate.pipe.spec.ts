import { TruncatePipe } from './truncate.pipe';

describe('TruncatePipe', () => {
  const pipe = new TruncatePipe();

  // Q147: pure pipe unit tests (no TestBed required).
  it('returns original text when shorter than max length', () => {
    expect(pipe.transform('Angular', 20)).toBe('Angular');
  });

  it('truncates long text with default ellipsis', () => {
    expect(pipe.transform('1234567890', 5)).toBe('12345...');
  });

  it('supports custom ellipsis argument', () => {
    expect(pipe.transform('1234567890', 5, ' [more]')).toBe('12345 [more]');
  });

  it('handles null safely', () => {
    expect(pipe.transform(null)).toBe('');
  });
});
