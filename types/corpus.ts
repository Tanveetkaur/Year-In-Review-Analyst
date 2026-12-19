/** Core data model for uploaded sources after parsing. */

export const ALLOWED_EXTENSIONS = ["txt", "md", "ics", "csv", "pdf", "json", "docx"] as const;
export type AllowedExt = (typeof ALLOWED_EXTENSIONS)[number];

/** How a citation points into a source. */
export type LocatorKind = "line" | "row" | "date";

export type SourceKind = "text" | "markdown" | "calendar" | "table" | "pdf" | "json" | "docx" | "context";

export interface CalendarEvent {
  summary: string;
  /** `YYYY-MM-DD` (all-day) or `YYYY-MM-DDTHH:mm` (floating local time). */
  start: string;
  allDay: boolean;
  durationMin: number;
  recurring: boolean;
  /** 1-based line of `BEGIN:VEVENT` in the unfolded file. */
  line: number;
}

export interface TableData {
  header: string[];
  /** Data rows. `rows[i]` is spreadsheet row `i + 2` (row 1 is the header). */
  rows: string[][];
}

/**
 * A parsed, analysis-ready source. `lines` are the verification units that
 * citations are checked against (1-based: `lines[0]` is line/row 1).
 */
export interface ParsedSource {
  id: string;
  fileName: string;
  kind: SourceKind;
  locator: LocatorKind;
  isPrivate: boolean;
  lines: string[];
  table?: TableData;
  events?: CalendarEvent[];
}

export type Mode = "personal" | "team";
