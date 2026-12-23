import { downloadCsv } from "@/lib/csv";
import { judgeOf, shortId, type UpsolveProblem } from "@/types/UpsolveProblem";

export const CSV_HEADER = [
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
];

const JUDGES = { codeforces: "Codeforces", atcoder: "AtCoder" } as const;

/** "2026-12-23" in the reader's own time zone; empty when the date is unknown. */
function day(at: string | number | null | undefined) {
  if (!at) return "";
  // Solve times are stored in seconds by older records and milliseconds by newer ones.
  const d = new Date(typeof at === "number" && at < 1e10 ? at * 1000 : at);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The queue as spreadsheet rows, header first, in the order given. */
export function queueRows(problems: UpsolveProblem[]): unknown[][] {
  return [
    CSV_HEADER,
    ...problems.map((p) => [
      JUDGES[judgeOf(p)],
      shortId(p),
      p.name,
      p.rating || "",
      (p.tags ?? []).join(", "),
      p.solvedTime ? "solved" : "open",
      day(p.createdAt),
      day(p.solvedTime),
      p.note ?? "",
      p.url,
    ]),
  ];
}

/** Saves the given problems as upsolve-queue-2026-12-23.csv. */
export function exportQueueCsv(problems: UpsolveProblem[], now = new Date()) {
  downloadCsv(`upsolve-queue-${day(now.getTime())}.csv`, queueRows(problems));
}
