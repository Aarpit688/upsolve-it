import { expectedTimeSecondsFromRating } from "@/services/training/expectedTime";

it.each([
  [0, 10],
  [1200, 10],
  [1201, 20],
  [1600, 20],
  [1601, 30],
  [2000, 30],
  [2001, 45],
  [2400, 45],
  [2401, 60],
  [3500, 60],
])("gives a problem rated %i %i minutes", (rating, minutes) => {
  expect(expectedTimeSecondsFromRating(rating)).toBe(minutes * 60);
});
