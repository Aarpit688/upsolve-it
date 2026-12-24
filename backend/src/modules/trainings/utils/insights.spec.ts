import { buildInsightAndRecommendation } from './insights';

describe('buildInsightAndRecommendation', () => {
  it('returns fast and slow solve insights when solved', () => {
    expect(
      buildInsightAndRecommendation({
        isSolved: true,
        speedStatus: 'fast',
        problemRating: 1500,
        userRating: 1500,
        attempts: 1,
      }).insightMessage,
    ).toContain('faster than expected');

    expect(
      buildInsightAndRecommendation({
        isSolved: true,
        speedStatus: 'slow',
        problemRating: 1500,
        userRating: 1500,
        attempts: 1,
      }).insightMessage,
    ).toContain('longer than expected');
  });

  it('distinguishes unsolved problems at/below vs above userRating', () => {
    expect(
      buildInsightAndRecommendation({
        isSolved: false,
        speedStatus: 'unsolved',
        problemRating: 1600,
        userRating: 1600,
        attempts: 1,
      }).insightMessage,
    ).toContain('within your current range');

    expect(
      buildInsightAndRecommendation({
        isSolved: false,
        speedStatus: 'unsolved',
        problemRating: 1601,
        userRating: 1600,
        attempts: 1,
      }).insightMessage,
    ).toContain('above your current level');
  });

  it('flags easy normal solves at exact userRating - 300 boundary and solid solves otherwise', () => {
    expect(
      buildInsightAndRecommendation({
        isSolved: true,
        speedStatus: 'normal',
        problemRating: 1300,
        userRating: 1600,
        attempts: 1,
      }).insightMessage,
    ).toContain('too easy');

    expect(
      buildInsightAndRecommendation({
        isSolved: true,
        speedStatus: 'normal',
        problemRating: 1301,
        userRating: 1600,
        attempts: 1,
      }).insightMessage,
    ).toContain('Solid solve');
  });
});
