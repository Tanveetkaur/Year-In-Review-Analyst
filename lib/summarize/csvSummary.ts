import type { ParsedSource, TableData } from "@/types/corpus";
import { parseCsv } from "@/lib/parsers/csv";

const ISO_MONTH_RE = /\b(20\d{2})[-/](0[1-9]|1[0-2])(?:[-/](0[1-9]|[12]\d|3[01]))?\b/;

function extractMonthKey(cell: string): string | null {
  const m = ISO_MONTH_RE.exec(cell);
  if (!m) return null;
  return `${m[1]}-${m[2]}`;
}

function parseNumeric(cell: string): number | null {
  const cleaned = cell.replace(/[$,%\s]/g, "");
  if (cleaned === "" || !/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/**
 * Condenses a CSV source into column stats, monthly totals, top categories,
 * and verbatim row-numbered samples so Gemini gets aggregate accuracy at a
 * fraction of the token cost while keeping exact row citations.
 */
export function summarizeCsv(src: ParsedSource, maxChars: number): string {
  const table: TableData | undefined =
    src.table ?? (src.lines.length > 0 ? safeReparse(src.lines) : undefined);

  if (!table || table.rows.length === 0) {
    return src.lines
      .slice(0, 50)
      .map((l, idx) => `[row ${idx + 1}] ${l}`)
      .join("\n")
      .slice(0, maxChars);
  }

  const { header, rows } = table;
  const colCount = header.length;

  // Detect date column, numeric columns, and low-cardinality category columns.
  let dateCol = -1;
  const numericCols: number[] = [];
  const categoryCols: number[] = [];

  for (let c = 0; c < colCount; c++) {
    const sample = rows.slice(0, 80).map((r) => r[c] ?? "").filter((v) => v !== "");
    if (sample.length === 0) continue;

    const dateHits = sample.filter((v) => extractMonthKey(v) !== null).length;
    if (dateCol === -1 && dateHits / sample.length >= 0.6) {
      dateCol = c;
      continue;
    }

    const numHits = sample.filter((v) => parseNumeric(v) !== null).length;
    if (numHits / sample.length >= 0.75) {
      numericCols.push(c);
      continue;
    }

    const distinct = new Set(sample.map((v) => v.toLowerCase()));
    if (distinct.size >= 2 && distinct.size <= Math.min(12, Math.ceil(sample.length * 0.5))) {
      categoryCols.push(c);
    }
  }

  const out: string[] = [];
  out.push(`CSV Summary · ${rows.length} data rows · columns: [row 1] ${src.lines[0] ?? header.join(", ")}`);

  // Monthly aggregates if a date column exists.
  if (dateCol !== -1) {
    const byMonth = new Map<string, { count: number; sums: Record<number, number> }>();
    for (const r of rows) {
      const mk = extractMonthKey(r[dateCol] ?? "");
      if (!mk) continue;
      let entry = byMonth.get(mk);
      if (!entry) {
        entry = { count: 0, sums: {} };
        byMonth.set(mk, entry);
      }
      entry.count++;
      for (const nc of numericCols) {
        const val = parseNumeric(r[nc] ?? "");
        if (val !== null) entry.sums[nc] = (entry.sums[nc] ?? 0) + val;
      }
    }

    const monthsSorted = Array.from(byMonth.keys()).sort();
    if (monthsSorted.length > 0) {
      out.push(`Date coverage (${header[dateCol]}): ${monthsSorted[0]} to ${monthsSorted[monthsSorted.length - 1]}`);
      out.push("Monthly rollups:");
      for (const mk of monthsSorted) {
        const e = byMonth.get(mk)!;
        const metrics = numericCols
          .map((nc) => `${header[nc]}=${formatNum(e.sums[nc] ?? 0)}`)
          .join(", ");
        out.push(`  ${mk}: ${e.count} rows${metrics ? ` (${metrics})` : ""}`);
      }
    }
  }

  // Top categories.
  for (const cc of categoryCols.slice(0, 2)) {
    const counts = new Map<string, number>();
    for (const r of rows) {
      const v = (r[cc] ?? "").trim();
      if (!v) continue;
      counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    const top = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([k, n]) => `${k} (${n})`)
      .join(", ");
    if (top) out.push(`Top ${header[cc]}: ${top}`);
  }

  // Pick verbatim row-numbered samples: extrema on numeric columns + evenly spaced rows across the file.
  const pickedLineIndices = new Set<number>();
  for (const nc of numericCols.slice(0, 3)) {
    let minIdx = -1;
    let maxIdx = -1;
    let minVal = Infinity;
    let maxVal = -Infinity;
    rows.forEach((r, rIdx) => {
      const val = parseNumeric(r[nc] ?? "");
      if (val === null) return;
      if (val < minVal) {
        minVal = val;
        minIdx = rIdx + 1; // +1 because src.lines[0] is header row 1
      }
      if (val > maxVal) {
        maxVal = val;
        maxIdx = rIdx + 1;
      }
    });
    if (minIdx > 0) pickedLineIndices.add(minIdx);
    if (maxIdx > 0) pickedLineIndices.add(maxIdx);
  }

  // Add rows across every month (or evenly spaced if undated) until budget fills.
  const targetSamples = Math.min(rows.length, 20);
  const step = Math.max(1, Math.floor(rows.length / targetSamples));
  for (let rIdx = 0; rIdx < rows.length; rIdx += step) {
    pickedLineIndices.add(rIdx + 1);
  }

  out.push("Verbatim rows (cite with locator kind='row' and the exact row number):");
  const headerStr = out.join("\n");
  let used = headerStr.length;
  const sampleLines: string[] = [];

  for (const lineIdx of Array.from(pickedLineIndices).sort((a, b) => a - b)) {
    const rawLine = src.lines[lineIdx];
    if (!rawLine) continue;
    const trimmedLine = rawLine.length > 220 ? rawLine.slice(0, 220) : rawLine;
    const formatted = `[row ${lineIdx + 1}] ${trimmedLine}`;
    if (used + formatted.length + 1 > maxChars) break;
    sampleLines.push(formatted);
    used += formatted.length + 1;
  }

  return `${headerStr}\n${sampleLines.join("\n")}`;
}

function safeReparse(lines: string[]): TableData | undefined {
  try {
    return parseCsv(lines.join("\n"));
  } catch {
    return undefined;
  }
}

function formatNum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}
