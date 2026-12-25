import {
  averageEffectiveProblemRatingForSession,
  effectiveProblemRatingAt,
} from "@/services/training/effectiveProblemRating";
import type { Training } from "@/types/Training";
import type { TrainingProblem } from "@/types/TrainingProblem";

const problem = (rating: number): TrainingProblem => ({
  contestId: 1,
  problemsetName: "",
  index: "A",
  name: "Watermelon",
  type: "PROGRAMMING",
  points: 0,
  rating,
  tags: [],
  url: "https://codeforces.com/contest/1/problem/A",
  solvedTime: null,
});
const customRatings = { P1: 1000, P2: 1100, P3: 1200, P4: 1300 };

it("uses the problem's own rating first", () => {
  expect(effectiveProblemRatingAt(problem(1700), 0, customRatings)).toBe(1700);
});

it("uses the target of the problem's place when the problem has no rating", () => {
  expect(effectiveProblemRatingAt(problem(0), 0, customRatings)).toBe(1000);
  expect(effectiveProblemRatingAt(problem(0), 3, customRatings)).toBe(1300);
  expect(
    effectiveProblemRatingAt(problem(0), 7, { ...customRatings, P8: 1900 }),
  ).toBe(1900);
});

it("falls back to 1500 when neither is known", () => {
  expect(effectiveProblemRatingAt(problem(0), 0, undefined)).toBe(1500);
  expect(effectiveProblemRatingAt(problem(0), 4, customRatings)).toBe(1500);
  expect(effectiveProblemRatingAt(problem(0), 8, customRatings)).toBe(1500);
});

it("averages the rating each problem counts as", () => {
  const session = (problems: TrainingProblem[]): Training => ({
    startTime: 1000,
    endTime: 5000,
    customRatings,
    problems,
    performance: 0,
  });
  expect(
    averageEffectiveProblemRatingForSession(session([problem(1700), problem(0)])),
  ).toBe(1400); // 1700 and P2's 1100
  expect(averageEffectiveProblemRatingForSession(session([]))).toBe(0);
});
