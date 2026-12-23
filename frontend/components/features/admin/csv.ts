/** Admin exports share the site's CSV writer. */
export { downloadCsv } from "@/lib/csv";

/** "3 days ago" style, for when someone last did something. */
export function ago(at?: string | number | null) {
  if (!at) return "Never";
  const ms = Date.now() - new Date(at).getTime();
  const units: [number, string][] = [
    [86_400_000 * 365, "year"],
    [86_400_000 * 30, "month"],
    [86_400_000, "day"],
    [3_600_000, "hour"],
    [60_000, "minute"],
  ];
  for (const [size, unit] of units)
    if (ms >= size) {
      const n = Math.floor(ms / size);
      return `${n} ${unit}${n > 1 ? "s" : ""} ago`;
    }
  return "Just now";
}
