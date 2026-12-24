import { computeSpeedStatus } from './speed-status';

describe('computeSpeedStatus', () => {
  it('returns unsolved regardless of time when not solved', () => {
    expect(computeSpeedStatus(false, 100, 1200)).toBe('unsolved');
    expect(computeSpeedStatus(false, null, 1200)).toBe('unsolved');
  });

  it('returns normal when timeSpentSeconds is missing or non-positive', () => {
    expect(computeSpeedStatus(true, null, 1200)).toBe('normal');
    expect(computeSpeedStatus(true, undefined, 1200)).toBe('normal');
    expect(computeSpeedStatus(true, 0, 1200)).toBe('normal');
    expect(computeSpeedStatus(true, -10, 1200)).toBe('normal');
  });

  it('classifies fast, normal, and slow cleanly at exact thresholds', () => {
    const expected = 1000;
    // Fast threshold: strictly < 0.6 * expected (600)
    expect(computeSpeedStatus(true, 599, expected)).toBe('fast');
    expect(computeSpeedStatus(true, 600, expected)).toBe('normal');
    // Slow threshold: strictly > 1.5 * expected (1500)
    expect(computeSpeedStatus(true, 1500, expected)).toBe('normal');
    expect(computeSpeedStatus(true, 1501, expected)).toBe('slow');
  });
});
