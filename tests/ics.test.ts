import { describe, expect, it } from "vitest";
import { ParseError } from "@/lib/errors";
import { eventsToLines, parseDuration, parseIcs, unfoldIcs } from "@/lib/parsers/ics";
import { summarizeIcs } from "@/lib/summarize/icsSummary";
import type { ParsedSource } from "@/types/corpus";

describe("parseIcs", () => {
  it("unfolds continuation lines and parses date, floating date-time, UTC, TZID, DURATION, and RRULE", () => {
    const raw = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      "DTSTART;TZID=America/New_York:20250812T090000",
      "DTEND;TZID=America/New_York:20250812T123000",
      "SUMMARY:Horizon Deep",
      "  Work Sprint",
      "RRULE:FREQ=WEEKLY;COUNT=4",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "DTSTART;VALUE=DATE:20250308",
      "SUMMARY:Atlas Launch\\, Production",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "DTSTART:20251014T140000Z",
      "DURATION:PT1H45M",
      "SUMMARY:Customer Escalation",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const unfolded = unfoldIcs(raw);
    expect(unfolded).toContain("SUMMARY:Horizon Deep Work Sprint");

    const events = parseIcs(raw);
    expect(events).toHaveLength(3);

    // Sorted chronologically
    expect(events[0]).toMatchObject({
      summary: "Atlas Launch, Production",
      start: "2025-03-08",
      allDay: true,
    });
    expect(events[1]).toMatchObject({
      summary: "Horizon Deep Work Sprint",
      start: "2025-08-12T09:00",
      allDay: false,
      durationMin: 210,
      recurring: true,
    });
    expect(events[2]).toMatchObject({
      summary: "Customer Escalation",
      start: "2025-10-14T14:00",
      durationMin: 105,
      recurring: false,
    });
  });

  it("parses ISO-8601 durations and rejects non-iCalendar text", () => {
    expect(parseDuration("PT1H30M")).toBe(90);
    expect(parseDuration("P2D")).toBe(2880);
    expect(() => parseIcs("just plain notes without calendar header")).toThrowError(ParseError);
  });

  it("produces dated verification lines and monthly rollups in summarizeIcs", () => {
    const raw = [
      "BEGIN:VCALENDAR",
      "BEGIN:VEVENT",
      "DTSTART:20251014T090000",
      "DTEND:20251014T110000",
      "SUMMARY:Architecture Review",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\n");

    const events = parseIcs(raw);
    const lines = eventsToLines(events);
    const src: ParsedSource = {
      id: "cal-1",
      fileName: "work.ics",
      kind: "calendar",
      locator: "date",
      isPrivate: false,
      lines,
      events,
    };

    const summary = summarizeIcs(src, 4000);
    expect(summary).toContain("2025-10: 1 events");
    expect(summary).toContain("2.0h timed meetings");
    expect(summary).toContain("[date 2025-10-14] 2025-10-14 09:00 · Architecture Review (120 min)");
  });
});
