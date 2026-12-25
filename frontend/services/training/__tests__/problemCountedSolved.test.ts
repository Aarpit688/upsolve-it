import {
  isTrainingProblemCountedSolved,
  trainingSessionHasSolve,
} from "@/services/training/problemCountedSolved";
import type { Training } from "@/types/Training";
import type { TrainingProblem } from "@/types/TrainingProblem";

const problem = (over: Partial<TrainingProblem> = {}): TrainingProblem => ({
  contestId: 1,
  problemsetName: "",
  index: "A",
  name: "Watermelon",
  type: "PROGRAMMING",
  points: 0,
  rating: 800,
  tags: [],
  url: "https://codeforces.com/contest/1/problem/A",
  solvedTime: null,
  ...over,
});
const session = (problems: TrainingProblem[]): Training => ({
  startTime: 1000,
  endTime: 5000,
  customRatings: { P1: 800, P2: 900, P3: 1000, P4: 1100 },
  problems,
  performance: 0,
});

it("counts a problem marked solved, with or without a time", () => {
  expect(isTrainingProblemCountedSolved(problem({ isSolved: true }))).toBe(true);
});

it("counts a problem with a solve time in either field", () => {
  expect(isTrainingProblemCountedSolved(problem({ solvedAt: 2000 }))).toBe(true);
  expect(isTrainingProblemCountedSolved(problem({ solvedTime: 2000 }))).toBe(
    true,
  );
});

it("does not count a problem without a real solve time", () => {
  expect(isTrainingProblemCountedSolved(problem())).toBe(false);
  for (const solvedTime of [0, -1, NaN, Infinity])
    expect(isTrainingProblemCountedSolved(problem({ solvedTime }))).toBe(false);
});

it("says a session has a solve when any of its problems counts", () => {
  const solved = problem({ solvedTime: 2000 });
  expect(trainingSessionHasSolve(session([problem(), solved]))).toBe(true);
  expect(trainingSessionHasSolve(session([problem(), problem()]))).toBe(false);
  expect(trainingSessionHasSolve(session([]))).toBe(false);
});
