/** One cell: always quoted, with inner quotes doubled, so a comma, a quote or
 *  a line break stays inside it. A leading = + - @ (or a tab or carriage
 *  return) is defused so a spreadsheet never runs it as a formula. */
const cell = (value: unknown) => {
  const text = value == null ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};

/** Rows as CSV text (RFC 4180): quoted cells, lines ended by CRLF. */
export const toCsv = (rows: unknown[][]) =>
  rows.map((row) => row.map(cell).join(",") + "\r\n").join("");

/** Saves rows as a CSV file. The byte order mark lets Excel read it as UTF-8. */
export function downloadCsv(name: string, rows: unknown[][]) {
  const blob = new Blob(["\uFEFF", toCsv(rows)], {
    type: "text/csv;charset=utf-8",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}
