import { expectedTimeSecondsFromRating } from './expected-time';

describe('expectedTimeSecondsFromRating', () => {
  it('returns exact expected seconds at every rating boundary', () => {
    expect(expectedTimeSecondsFromRating(800)).toBe(600);
    expect(expectedTimeSecondsFromRating(1200)).toBe(600);
    expect(expectedTimeSecondsFromRating(1201)).toBe(1200);
    expect(expectedTimeSecondsFromRating(1600)).toBe(1200);
    expect(expectedTimeSecondsFromRating(1601)).toBe(1800);
    expect(expectedTimeSecondsFromRating(2000)).toBe(1800);
    expect(expectedTimeSecondsFromRating(2001)).toBe(2700);
    expect(expectedTimeSecondsFromRating(2400)).toBe(2700);
    expect(expectedTimeSecondsFromRating(2401)).toBe(3600);
    expect(expectedTimeSecondsFromRating(3500)).toBe(3600);
  });
});
