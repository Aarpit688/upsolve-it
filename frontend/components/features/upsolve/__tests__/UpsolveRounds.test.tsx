import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { parseCsv, readBlob } from "@/test/csv";
import UpsolveRounds from "../UpsolveRounds";

const problem = (contestId: number, index: string, extra = {}) =>
  ({
    contestId,
    index,
    name: `Problem ${contestId}${index}`,
    rating: 1200,
    tags: [],
    url: `https://codeforces.com/contest/${contestId}/problem/${index}`,
    solvedTime: null,
    ...extra,
  }) as any;

const actions = {
  onDelete: jest.fn(),
  onSaveNote: jest.fn(),
  onSkipResolve: jest.fn(),
};

const exportButton = () => screen.getByRole("button", { name: /export csv/i });

/** Catches the file the button saves instead of letting jsdom navigate. */
function catchDownload() {
  const saved: { name?: string; blob?: Blob } = {};
  URL.createObjectURL = jest.fn((blob: Blob) => {
    saved.blob = blob;
    return "blob:queue";
  });
  URL.revokeObjectURL = jest.fn();
  jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.name = this.download;
  });
  return saved;
}

const csvOf = async (blob: Blob) =>
  parseCsv((await readBlob(blob)).subarray(3).toString("utf8"));

afterEach(() => {
  jest.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

it("is disabled when the view lists no problem, and exports the cleared ones", async () => {
  const saved = catchDownload();
  render(
    <UpsolveRounds
      problems={[problem(10, "A", { solvedTime: 1_700_000_000 })]}
      history={[]}
      {...actions}
    />,
  );

  expect(screen.getByText("Nothing left here.")).toBeInTheDocument();
  expect(exportButton()).toBeDisabled();
  fireEvent.click(exportButton());
  expect(URL.createObjectURL).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: /cleared/i }));
  expect(exportButton()).toBeEnabled();
  fireEvent.click(exportButton());
  const rows = await csvOf(saved.blob!);
  expect(rows.map((r) => [r[1], r[5]])).toEqual([
    ["Problem id", "Status"],
    ["10A", "solved"],
  ]);
});

it("downloads exactly the rows the current filter shows, in page order", async () => {
  // A tag filter in the page address, as a shared link would carry it.
  window.history.replaceState(null, "", "/upsolve?tag=dp");
  const note = 'Binary search, "lower" bound\nthen two pointers';
  const saved = catchDownload();
  render(
    <UpsolveRounds
      problems={[
        problem(10, "A", { tags: ["dp"], createdAt: "2026-11-01T12:00:00Z" }),
        problem(10, "B", { tags: ["math"], createdAt: "2026-11-01T12:00:00Z" }),
        problem(20, "C", {
          tags: ["dp", "greedy"],
          note,
          createdAt: "2026-12-01T12:00:00Z",
        }),
        // solved, so the open view does not list it
        problem(20, "D", {
          tags: ["dp"],
          solvedTime: 1_765_000_000,
          createdAt: "2026-12-01T12:00:00Z",
        }),
      ]}
      history={[]}
      {...actions}
    />,
  );

  fireEvent.click(exportButton());

  expect(saved.name).toMatch(/^upsolve-queue-\d{4}-\d{2}-\d{2}\.csv$/);
  const rows = await csvOf(saved.blob!);
  expect(rows).toEqual([
    [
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
    ],
    [
      "Codeforces",
      "20C",
      "Problem 20C",
      "1200",
      "dp, greedy",
      "open",
      "2026-12-01",
      "",
      note,
      "https://codeforces.com/contest/20/problem/C",
    ],
    [
      "Codeforces",
      "10A",
      "Problem 10A",
      "1200",
      "dp",
      "open",
      "2026-11-01",
      "",
      "",
      "https://codeforces.com/contest/10/problem/A",
    ],
  ]);
});
