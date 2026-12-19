import { ParseError } from "@/lib/errors";
import type { CalendarEvent } from "@/types/corpus";
import { normalizeText } from "./text";

interface RawProp {
  name: string;
  params: Record<string, string>;
  value: string;
}

/** Unfolds RFC 5545 continuation lines (lines starting with a space or tab). */
export function unfoldIcs(raw: string): string[] {
  const out: string[] = [];
  for (const line of normalizeText(raw).split("\n")) {
    if ((line.startsWith(" ") || line.startsWith("\t")) && out.length > 0) {
      out[out.length - 1] += line.slice(1);
    } else {
      out.push(line);
    }
  }
  return out;
}

function parseProp(line: string): RawProp | null {
  const colon = line.indexOf(":");
  if (colon <= 0) return null;
  const [name = "", ...paramParts] = line.slice(0, colon).split(";");
  const params: Record<string, string> = {};
  for (const p of paramParts) {
    const eq = p.indexOf("=");
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1);
  }
  return { name: name.toUpperCase(), params, value: line.slice(colon + 1) };
}

function unescapeText(v: string): string {
  return v.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();
}

/** Parses `20251014`, `20251014T090000`, `20251014T090000Z` into a floating local string. */
export function parseIcsDate(value: string, params: Record<string, string> = {}): { iso: string; allDay: boolean } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?Z?)?$/.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi] = m;
  const allDay = params.VALUE === "DATE" || h === undefined;
  return { iso: allDay ? `${y}-${mo}-${d}` : `${y}-${mo}-${d}T${h}:${mi}`, allDay };
}

function toMinutes(iso: string): number {
  const [date = "", time = "00:00"] = iso.split("T");
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  return Date.UTC(y!, mo! - 1, d!, h, mi) / 60000;
}

/** Parses ISO-8601 durations like `PT1H30M`, `P1D`. */
export function parseDuration(value: string): number {
  const m = /^-?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value.trim());
  if (!m) return 0;
  const [, w, d, h, mi] = m.map((x) => Number(x ?? 0));
  return (w! * 7 + d!) * 1440 + h! * 60 + mi!;
}

/** Parses an .ics calendar into flat events. Events without DTSTART are skipped. */
export function parseIcs(raw: string): CalendarEvent[] {
  const lines = unfoldIcs(raw);
  if (!lines.some((l) => l.trim().toUpperCase() === "BEGIN:VCALENDAR")) {
    throw new ParseError("invalid_ics", "Missing BEGIN:VCALENDAR — not an iCalendar file");
  }

  const events: CalendarEvent[] = [];
  let current: RawProp[] | null = null;
  let startLine = 0;

  lines.forEach((line, idx) => {
    const upper = line.trim().toUpperCase();
    if (upper === "BEGIN:VEVENT") {
      current = [];
      startLine = idx + 1;
      return;
    }
    if (upper === "END:VEVENT") {
      if (current) {
        const ev = buildEvent(current, startLine);
        if (ev) events.push(ev);
      }
      current = null;
      return;
    }
    if (current) {
      const prop = parseProp(line);
      if (prop) current.push(prop);
    }
  });

  return events.sort((a, b) => a.start.localeCompare(b.start));
}

function buildEvent(props: RawProp[], line: number): CalendarEvent | null {
  const get = (n: string) => props.find((p) => p.name === n);
  const dtStart = get("DTSTART");
  const start = dtStart ? parseIcsDate(dtStart.value, dtStart.params) : null;
  if (!start) return null;

  let durationMin = 0;
  const dtEnd = get("DTEND");
  const end = dtEnd ? parseIcsDate(dtEnd.value, dtEnd.params) : null;
  if (end) durationMin = Math.max(0, toMinutes(end.iso) - toMinutes(start.iso));
  else if (get("DURATION")) durationMin = parseDuration(get("DURATION")!.value);

  return {
    summary: unescapeText(get("SUMMARY")?.value ?? "(untitled)") || "(untitled)",
    start: start.iso,
    allDay: start.allDay,
    durationMin,
    recurring: Boolean(get("RRULE")),
    line,
  };
}

/** Verification lines: one human-readable line per event, date first. */
export function eventsToLines(events: CalendarEvent[]): string[] {
  return events.map((e) => {
    const [date, time] = e.start.split("T");
    const when = time ? `${date} ${time}` : `${date} (all day)`;
    const dur = !e.allDay && e.durationMin > 0 ? ` (${e.durationMin} min)` : "";
    return `${when} · ${e.summary}${dur}${e.recurring ? " [recurring]" : ""}`;
  });
}
