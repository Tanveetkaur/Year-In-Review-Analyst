import { describe, expect, it } from "vitest";
import { ParseError } from "@/lib/errors";
import { parseCsv, tableToLines } from "@/lib/parsers/csv";
import { summarizeCsv } from "@/lib/summarize/csvSummary";
import type { ParsedSource } from "@/types/corpus";

describe("parseCsv", () => {
  it("parses quoted fields, escaped quotes, embedded commas, and embedded newlines", () => {
    const raw =
      '\uFEFFdate,category,amount,notes\r\n' +
      '2025-01-10,Learning,49.50,"Read ""Designing Data-Intensive Apps"", ch. 1-3"\r\n' +
      '2025-02-14,Takeout,120.00,"Late sprint\r\nwith two deploys"\r\n';

    const table = parseCsv(raw);
    expect(table.header).toEqual(["date", "category", "amount", "notes"]);
    expect(table.rows).toHaveLength(2);
    expect(table.rows[0]).toEqual([
      "2025-01-10",
      "Learning",
      "49.50",
      'Read "Designing Data-Intensive Apps", ch. 1-3',
    ]);
    expect(table.rows[1]?.[3]).toBe("Late sprint\nwith two deploys");
  });

  it("auto-detects semicolon-delimited CSVs and preserves 1-based spreadsheet row numbering", () => {
    const raw = "date;hours;project\n2025-03-01;6.5;Atlas\n2025-03-02;7.0;Horizon";
    const table = parseCsv(raw);
    const lines = tableToLines(table);

    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe("date, hours, project"); // row 1 = header
    expect(lines[1]).toBe("2025-03-01, 6.5, Atlas"); // row 2 = first data row
    expect(lines[2]).toBe("2025-03-02, 7.0, Horizon"); // row 3 = second data row
  });

  it("throws ParseError with row position on unterminated quotes and on empty input", () => {
    expect(() => parseCsv("   \r\n ")).toThrowError(ParseError);

    try {
      parseCsv('date,notes\n2025-04-01,"ok"\n2025-04-02,"unterminated quote');
      expect.fail("Expected ParseError");
    } catch (err) {
      expect(err).toBeInstanceOf(ParseError);
      expect((err as ParseError).reason).toBe("invalid_csv");
      expect((err as ParseError).position).toBe(3);
    }
  });

  it("aggregates monthly totals and includes row-numbered verbatim samples in summarizeCsv", () => {
    const raw = [
      "date,category,amount_usd,focus_hours",
      "2025-01-10,Dining,40,18",
      "2025-01-24,Dining,60,19",
      "2025-10-15,Takeout,250,4",
    ].join("\n");
    const table = parseCsv(raw);
    const src: ParsedSource = {
      id: "csv-1",
      fileName: "spend.csv",
      kind: "table",
      locator: "row",
      isPrivate: false,
      lines: tableToLines(table),
      table,
    };

    const summary = summarizeCsv(src, 8000);
    expect(summary).toContain("2025-01: 2 rows");
    expect(summary).toContain("amount_usd=100");
    expect(summary).toContain("2025-10: 1 rows");
    expect(summary).toContain("[row 4] 2025-10-15, Takeout, 250, 4");
  });
});
