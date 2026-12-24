import { isProblemMarkedSolved, toPlainProblem } from './problem-solved';

describe('problem-solved helpers', () => {
  it('unwraps Mongoose-like subdocuments via toObject()', () => {
    const subdoc = { toObject: () => ({ id: '1A', isSolved: true }) };
    expect(toPlainProblem(subdoc)).toEqual({ id: '1A', isSolved: true });
    expect(isProblemMarkedSolved(subdoc)).toBe(true);
  });

  it('treats explicit isSolved=true and positive timestamps as solved', () => {
    expect(isProblemMarkedSolved({ isSolved: true })).toBe(true);
    expect(isProblemMarkedSolved({ solvedAt: 1700000000000 })).toBe(true);
    expect(isProblemMarkedSolved({ solvedTime: 1700000000000 })).toBe(true);
    expect(
      isProblemMarkedSolved({ solvedAt: new Date('2026-12-01T00:00:00Z') }),
    ).toBe(true);
    expect(
      isProblemMarkedSolved({
        solvedTime: { toNumber: () => 1700000000000 },
      }),
    ).toBe(true);
  });

  it('treats missing, zero, negative, or non-finite timestamps as unsolved', () => {
    expect(isProblemMarkedSolved({})).toBe(false);
    expect(isProblemMarkedSolved({ isSolved: false, solvedTime: 0 })).toBe(
      false,
    );
    expect(isProblemMarkedSolved({ solvedAt: 0 })).toBe(false);
    expect(isProblemMarkedSolved({ solvedAt: -5 })).toBe(false);
    expect(isProblemMarkedSolved({ solvedAt: Number.NaN })).toBe(false);
    expect(
      isProblemMarkedSolved({ solvedTime: Number.POSITIVE_INFINITY }),
    ).toBe(false);
    expect(isProblemMarkedSolved({ solvedTime: { toNumber: () => 0 } })).toBe(
      false,
    );
  });
});
