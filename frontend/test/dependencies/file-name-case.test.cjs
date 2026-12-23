const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const test = require("node:test");

// Windows and macOS cannot tell `./Insights` from `./insights`, Linux can.
// CI runs on Linux, so two source files in one folder whose names differ
// only by letter case would break only on a contributor's machine.
const clashes = (files) => {
  const names = new Map();
  for (const file of files) {
    if (!/\.(?:[cm]?[jt]sx?)$/.test(file)) continue;
    const stem = path.basename(file).split(".")[0];
    const key = `${path.dirname(file)}/${stem}`.toLowerCase();
    names.set(key, (names.get(key) ?? new Set()).add(stem));
  }
  return [...names].filter(([, stems]) => stems.size > 1).map(([key]) => key);
};

test("no two source files in a folder differ only by letter case", () => {
  assert.deepEqual(clashes(["a/Insights.tsx", "a/insights.ts"]), [
    "a/insights",
  ]);
  assert.deepEqual(clashes(["a/Board.tsx", "a/board.css", "b/board.ts"]), []);

  const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" });
  assert.deepEqual(clashes(tracked.split("\n")), []);
});
