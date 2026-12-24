import type { TrainingProblemStored } from '../schemas/training.schema';
import {
  averageEffectiveProblemRatingForSession,
  computeSessionPerformance,
} from './session-performance';

function makeProblem(
  overrides: Partial<TrainingProblemStored> = {},
): TrainingProblemStored {
  return {
    contestId: 1000,
    index: 'A',
    name: 'Sample',
    rating: 1500,
    tags: [],
    ...overrides,
  } as TrainingProblemStored;
}

describe('computeSessionPerformance', () => {
  const startTime = 1_700_000_000_000;
  const endTime = startTime + 120 * 60_000;

  it('handles an empty session and clamps to [600, 3500]', () => {
    expect(
      computeSessionPerformance({ startTime, endTime, problems: [] }, 1400),
    ).toBe(1400);
    expect(
      computeSessionPerformance({ startTime, endTime, problems: [] }, 300),
    ).toBe(600);
    expect(
      computeSessionPerformance({ startTime, endTime, problems: [] }, 4200),
    ).toBe(3500);
  });

  it('always stays within [600, 3500] for nothing solved and everything solved', () => {
    const ratings = [400, 800, 1500, 2400, 3800];
    for (const userRating of ratings) {
      const unsolved = computeSessionPerformance(
        {
          startTime,
          endTime,
          problems: [
            makeProblem({ rating: userRating }),
            makeProblem({ rating: userRating + 200 }),
          ],
        },
        userRating,
      );
      const allSolved = computeSessionPerformance(
        {
          startTime,
          endTime,
          problems: [
            makeProblem({
              rating: userRating,
              solvedTime: startTime + 5 * 60_000,
            }),
            makeProblem({
              rating: userRating + 200,
              solvedTime: startTime + 10 * 60_000,
            }),
          ],
        },
        userRating,
      );

      expect(unsolved).toBeGreaterThanOrEqual(600);
      expect(unsolved).toBeLessThanOrEqual(3500);
      expect(allSolved).toBeGreaterThanOrEqual(600);
      expect(allSolved).toBeLessThanOrEqual(3500);
      expect(allSolved).toBeGreaterThanOrEqual(unsolved);
    }
  });

  it('never lowers performance when one more problem is solved', () => {
    const baseProblems = [
      makeProblem({ rating: 1400 }),
      makeProblem({ rating: 1600 }),
      makeProblem({ rating: 1800 }),
      makeProblem({ rating: 2000 }),
    ];

    let prev = computeSessionPerformance(
      { startTime, endTime, problems: baseProblems },
      1600,
    );
    for (let k = 0; k < baseProblems.length; k++) {
      const updated = baseProblems.map((p, idx) =>
        idx <= k
          ? { ...p, solvedTime: startTime + (idx + 1) * 15 * 60_000 }
          : p,
      );
      const next = computeSessionPerformance(
        { startTime, endTime, problems: updated },
        1600,
      );
      expect(next).toBeGreaterThanOrEqual(prev);
      prev = next;
    }
  });

  it('falls back to customRatings and 1500 default in both performance and averageEffectiveProblemRatingForSession', () => {
    expect(averageEffectiveProblemRatingForSession(undefined, [])).toBe(0);

    const problems = [
      makeProblem({ rating: 0 }),
      makeProblem({ rating: undefined }),
      makeProblem({ rating: 1800 }),
    ];
    const customRatings = { P1: 1200 };
    expect(
      averageEffectiveProblemRatingForSession(customRatings, problems),
    ).toBe((1200 + 1500 + 1800) / 3);

    const perf = computeSessionPerformance(
      { startTime, endTime, customRatings, problems },
      1500,
    );
    expect(perf).toBeGreaterThanOrEqual(600);
    expect(perf).toBeLessThanOrEqual(3500);
  });
});
