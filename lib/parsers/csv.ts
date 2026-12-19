import { ParseError } from "@/lib/errors";
import type { TableData } from "@/types/corpus";
import { normalizeText } from "./text";

/**
 * RFC 4180 CSV parser (quoted fields, escaped quotes, embedded commas and
 * newlines, BOM, CRLF). Auto-detects `;` or tab delimiters from the header.
 */
export function parseCsv(raw: string): TableData {
  const text = normalizeText(raw);
  if (text.trim() === "") throw new ParseError("empty", "CSV file is empty");

  const delimiter = detectDelimiter(text);
  const records: string[][] = [];
  let field = "";
  let record: string[] = [];
  let inQuotes = false;
  let recordStartLine = 1;
  let line = 1;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        if (ch === "\n") line++;
        field += ch;
      }
      continue;
    }
    if (ch === '"' && field === "") {
      inQuotes = true;
    } else if (ch === delimiter) {
      record.push(field);
      field = "";
    } else if (ch === "\n") {
      record.push(field);
      records.push(record);
      record = [];
      field = "";
      line++;
      recordStartLine = line;
    } else {
      field += ch;
    }
  }

  if (inQuotes) {
    throw new ParseError("invalid_csv", `Unterminated quoted field starting near line ${recordStartLine}`, recordStartLine);
  }
  if (field !== "" || record.length > 0) {
    record.push(field);
    records.push(record);
  }

  const nonEmpty = records.filter((r) => !(r.length === 1 && r[0]!.trim() === ""));
  const [header, ...rows] = nonEmpty;
  if (!header) throw new ParseError("empty", "CSV file has no header row");

  return {
    header: header.map((h) => h.trim()),
    rows: rows.map((r) => r.map((c) => c.trim())),
  };
}

function detectDelimiter(text: string): string {
  const firstLine = text.slice(0, text.indexOf("\n") === -1 ? text.length : text.indexOf("\n"));
  const counts: Array<[string, number]> = [",", ";", "\t"].map((d) => [d, firstLine.split(d).length - 1]);
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0]![1] > 0 ? counts[0]![0] : ",";
}

/** Verification lines: line 1 is the header, line N is spreadsheet row N. */
export function tableToLines(table: TableData): string[] {
  return [table.header.join(", "), ...table.rows.map((r) => r.join(", "))];
}
