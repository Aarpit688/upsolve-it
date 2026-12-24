import {
  computeSpeedStatus,
  speedStatusLabel,
} from "@/services/training/speedStatus";

it("is fast under 60% of the expected time and slow over 150%", () => {
  expect(computeSpeedStatus(true, 599, 1000)).toBe("fast");
  expect(computeSpeedStatus(true, 600, 1000)).toBe("normal");
  expect(computeSpeedStatus(true, 1500, 1000)).toBe("normal");
  expect(computeSpeedStatus(true, 1501, 1000)).toBe("slow");
});

it("is unsolved whatever the time when the problem is not solved", () => {
  expect(computeSpeedStatus(false, 100, 1000)).toBe("unsolved");
  expect(computeSpeedStatus(false, null, 1000)).toBe("unsolved");
});

it("does not call a solve with no recorded time fast", () => {
  for (const time of [0, -5, null, undefined])
    expect(computeSpeedStatus(true, time, 1000)).toBe("normal");
});

it("has a label for each status", () => {
  expect(speedStatusLabel("fast")).toBe("solved fast");
  expect(speedStatusLabel("normal")).toBe("solved normally");
  expect(speedStatusLabel("slow")).toBe("solved slowly");
  expect(speedStatusLabel("unsolved")).toBe("unsolved");
});
