import { topWeakTags, weakScore, type TagAgg } from './weakness';

describe('weakness scoring', () => {
  it('weights unsolved problems twice as heavily as slow solves', () => {
    expect(weakScore({ unsolvedCount: 0, slowSolvedCount: 0 })).toBe(0);
    expect(weakScore({ unsolvedCount: 3, slowSolvedCount: 1 })).toBe(7);
  });

  it('filters zero-score tags, sorts descending, and enforces limit', () => {
    const byTag = new Map<string, TagAgg>([
      ['math', { unsolvedCount: 0, slowSolvedCount: 0 }],
      ['dp', { unsolvedCount: 2, slowSolvedCount: 1 }],
      ['graphs', { unsolvedCount: 3, slowSolvedCount: 0 }],
      ['greedy', { unsolvedCount: 0, slowSolvedCount: 2 }],
    ]);

    expect(topWeakTags(byTag, 2)).toEqual([
      { tag: 'graphs', score: 6, unsolvedCount: 3, slowSolvedCount: 0 },
      { tag: 'dp', score: 5, unsolvedCount: 2, slowSolvedCount: 1 },
    ]);
    expect(topWeakTags(new Map(), 5)).toEqual([]);
  });
});
