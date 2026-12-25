import {
  buildRatingsForMode,
  customRatingsFromProblems,
  ladderRatingsFromPerformance,
} from "@/services/training/modeRatings";
import type { TrainingMode } from "@/types/TrainingMode";

const ladder = { P1: 1300, P2: 1400, P3: 1600, P4: 1700 };

const expectBands = (ratings: number[]) => {
  for (const rating of ratings) {
    expect(rating % 100).toBe(0);
    expect(rating).toBeGreaterThanOrEqual(800);
    expect(rating).toBeLessThanOrEqual(3500);
  }
};

afterEach(() => jest.restoreAllMocks());

describe("ladderRatingsFromPerformance", () => {
  it("spreads the four problems from 300 below the level to 200 above it", () => {
    expect(ladderRatingsFromPerformance(1500)).toEqual({
      P1: 1200,
      P2: 1400,
      P3: 1500,
      P4: 1700,
    });
  });

  it("climbs in 100-point bands, with the last problem above the level", () => {
    for (let level = 800; level <= 3500; level += 10) {
      const { P1, P2, P3, P4 } = ladderRatingsFromPerformance(level);
      expectBands([P1, P2, P3, P4]);
      expect(P1).toBeLessThan(P2);
      expect(P2).toBeLessThan(P3);
      expect(P3).toBeLessThan(P4);
      if (level < 3500) expect(P4).toBeGreaterThan(level);
      expect(P1).toBeGreaterThanOrEqual(level - 350); // 300, then snapped
    }
  });
});

describe("buildRatingsForMode", () => {
  it.each<TrainingMode>(["ladder", "weakness"])(
    "gives a %s session the ladder's four ratings",
    (mode) => {
      expect(buildRatingsForMode(mode, 1500, ladder)).toEqual({
        ratings: [1300, 1400, 1600, 1700],
        durationMinutes: 120,
        showRatings: true,
        hideDetails: false,
      });
    },
  );

  it("keeps speed problems 400 to 100 below the user", () => {
    expect(buildRatingsForMode("speed", 1500, ladder)).toEqual({
      ratings: [1100, 1200, 1300, 1400],
      durationMinutes: 52,
      showRatings: true,
      hideDetails: false,
    });
  });

  it("puts contest problems around the user and hides their ratings", () => {
    expect(buildRatingsForMode("contest", 1500, ladder)).toEqual({
      ratings: [1300, 1500, 1600, 1700],
      durationMinutes: 120,
      showRatings: false,
      hideDetails: true,
    });
  });

  it.each([
    [0, 6, 180],
    [0.5, 7, 210],
    [0.999, 8, 240],
  ])(
    "gives an endurance session 30 more minutes for each problem over six (random %d)",
    (random, count, minutes) => {
      jest.spyOn(Math, "random").mockReturnValue(random);
      const { ratings, durationMinutes } = buildRatingsForMode(
        "endurance",
        1500,
        ladder,
      );
      expect(ratings).toHaveLength(count);
      expect(durationMinutes).toBe(minutes);
      expect(ratings).toEqual([...ratings].sort((a, b) => a - b));
      expect(ratings[0]).toBe(1400);
      expect(ratings.at(-1)).toBe(1600);
    },
  );

  it.each<TrainingMode>(["speed", "contest", "endurance"])(
    "keeps %s ratings on real bands for any user",
    (mode) => {
      for (const rating of [1, 800, 1234, 1999, 3500, 4000])
        expectBands(buildRatingsForMode(mode, rating, ladder).ratings);
    },
  );

  it("treats a user without a rating as 1500", () => {
    expect(buildRatingsForMode("speed", 0, ladder)).toEqual(
      buildRatingsForMode("speed", 1500, ladder),
    );
  });
});

describe("customRatingsFromProblems", () => {
  const rated = (...ratings: number[]) => ratings.map((rating) => ({ rating }));

  it("names each problem's rating by its place", () => {
    expect(customRatingsFromProblems(rated(900, 1000, 1100, 1200, 1300))).toEqual(
      { P1: 900, P2: 1000, P3: 1100, P4: 1200, P5: 1300 },
    );
  });

  it("fills the first four places with 800 when there are fewer problems", () => {
    expect(customRatingsFromProblems(rated(1400))).toEqual({
      P1: 1400,
      P2: 800,
      P3: 800,
      P4: 800,
    });
  });
});
