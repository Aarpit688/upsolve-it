import { CSV_HEADER, queueRows } from "../exportCsv";

const problem = (extra = {}) =>
  ({
    contestId: 1996,
    index: "D",
    name: "Fun",
    rating: 1900,
    tags: ["dp", "math"],
    url: "https://codeforces.com/contest/1996/problem/D",
    solvedTime: null,
    ...extra,
  }) as any;

// Noon UTC, so the local date is the same from UTC-11 to UTC+11.
const noon = (date: string) => `${date}T12:00:00Z`;

describe("queueRows", () => {
  it("starts with the ten columns the issue asks for", () => {
    expect(queueRows([])).toEqual([CSV_HEADER]);
    expect(CSV_HEADER).toEqual([
      "Judge",
      "Problem id",
      "Name",
      "Rating",
      "Tags",
      "Status",
      "Date added",
      "Date solved",
      "Note",
      "Link",
    ]);
  });

  it("writes an open Codeforces problem", () => {
    const [, row] = queueRows([
      problem({ createdAt: noon("2026-12-01"), note: "Try, again" }),
    ]);
    expect(row).toEqual([
      "Codeforces",
      "1996D",
      "Fun",
      1900,
      "dp, math",
      "open",
      "2026-12-01",
      "",
      "Try, again",
      "https://codeforces.com/contest/1996/problem/D",
    ]);
  });

  it("writes a solved AtCoder problem, solve times in seconds or milliseconds", () => {
    const solvedAt = Date.parse(noon("2026-12-20"));
    const atcoder = {
      judge: "atcoder",
      contestId: "abc300",
      index: "E",
      rating: 0,
      tags: undefined,
      url: "https://atcoder.jp/contests/abc300/tasks/abc300_e",
    };
    const [, inMs, inSeconds] = queueRows([
      problem({ ...atcoder, solvedTime: solvedAt }),
      problem({ ...atcoder, solvedTime: solvedAt / 1000 }),
    ]);
    expect(inMs).toEqual([
      "AtCoder",
      "ABC300 E",
      "Fun",
      "",
      "",
      "solved",
      "",
      "2026-12-20",
      "",
      "https://atcoder.jp/contests/abc300/tasks/abc300_e",
    ]);
    expect(inSeconds).toEqual(inMs);
  });

  it("leaves a date it cannot read empty", () => {
    const [, row] = queueRows([problem({ createdAt: "not a date" })]);
    expect(row[6]).toBe("");
  });
});
