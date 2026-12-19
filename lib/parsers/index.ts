import { ParseError } from "@/lib/errors";
import type { AllowedExt, ParsedSource, SourceKind } from "@/types/corpus";
import { parseCsv, tableToLines } from "./csv";
import { eventsToLines, parseIcs } from "./ics";
import { parseJsonToLines } from "./json";
import { toLines } from "./text";

export { parseCsv, tableToLines } from "./csv";
export { parseIcs, eventsToLines } from "./ics";
export { chunkLines } from "./chunk";

const KIND_BY_EXT: Record<AllowedExt, SourceKind> = {
  txt: "text",
  md: "markdown",
  ics: "calendar",
  csv: "table",
  pdf: "pdf",
  json: "json",
  docx: "docx",
};

/** Extensions parsed in the browser; the rest go through `/api/parse`. */
export const CLIENT_PARSEABLE: ReadonlySet<AllowedExt> = new Set(["txt", "md", "ics", "csv", "json"]);

type SourceBody = Omit<ParsedSource, "id" | "fileName" | "isPrivate">;

/** Turns raw text content into the analysis-ready body for a source. */
export function parseContent(ext: AllowedExt, content: string): SourceBody {
  const kind = KIND_BY_EXT[ext];
  switch (ext) {
    case "csv": {
      const table = parseCsv(content);
      return { kind, locator: "row", lines: tableToLines(table), table };
    }
    case "ics": {
      const events = parseIcs(content);
      if (events.length === 0) throw new ParseError("empty", "Calendar contains no events");
      return { kind, locator: "date", lines: eventsToLines(events), events };
    }
    case "json":
      return { kind, locator: "line", lines: parseJsonToLines(content) };
    default: {
      const lines = toLines(content);
      if (lines.every((l) => l.trim() === "")) {
        throw new ParseError(ext === "pdf" ? "no_text" : "empty", "No readable text found");
      }
      return { kind, locator: "line", lines };
    }
  }
}

/** Human-friendly stat for the file row, e.g. "212 lines". Returns a key + count for i18n. */
export function describeSource(src: Pick<ParsedSource, "kind" | "lines" | "table" | "events">): {
  key: "stat.lines" | "stat.rows" | "stat.events";
  count: number;
} {
  if (src.table) return { key: "stat.rows", count: src.table.rows.length };
  if (src.events) return { key: "stat.events", count: src.events.length };
  return { key: "stat.lines", count: src.lines.length };
}
