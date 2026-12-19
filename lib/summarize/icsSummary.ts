import type { CalendarEvent, ParsedSource } from "@/types/corpus";

function isoWeekKey(dateIso: string): string {
  const [y, m, d] = dateIso.slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y!, (m ?? 1) - 1, d ?? 1));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((dt.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

/**
 * Condenses an iCalendar source into monthly event counts, meeting hours,
 * recurring series, busiest weeks, and verbatim dated event lines for citations.
 */
export function summarizeIcs(src: ParsedSource, maxChars: number): string {
  const events: CalendarEvent[] = src.events ?? [];
  if (events.length === 0) {
    return src.lines
      .slice(0, 60)
      .map((l) => `[date ${l.slice(0, 10)}] ${l}`)
      .join("\n")
      .slice(0, maxChars);
  }

  const byMonth = new Map<string, { events: number; allDay: number; minutes: number; weeks: Set<string> }>();
  const byWeek = new Map<string, { events: number; minutes: number; startDate: string }>();
  const recurringTitles = new Map<string, number>();

  for (const ev of events) {
    const monthKey = ev.start.slice(0, 7);
    const weekKey = isoWeekKey(ev.start);

    let m = byMonth.get(monthKey);
    if (!m) {
      m = { events: 0, allDay: 0, minutes: 0, weeks: new Set() };
      byMonth.set(monthKey, m);
    }
    m.events++;
    m.weeks.add(weekKey);
    if (ev.allDay) m.allDay++;
    else m.minutes += ev.durationMin;

    let w = byWeek.get(weekKey);
    if (!w) {
      w = { events: 0, minutes: 0, startDate: ev.start.slice(0, 10) };
      byWeek.set(weekKey, w);
    }
    w.events++;
    if (!ev.allDay) w.minutes += ev.durationMin;

    if (ev.recurring) {
      recurringTitles.set(ev.summary, (recurringTitles.get(ev.summary) ?? 0) + 1);
    }
  }

  const out: string[] = [];
  const firstDate = events[0]!.start.slice(0, 10);
  const lastDate = events[events.length - 1]!.start.slice(0, 10);
  out.push(`Calendar Summary · ${events.length} events (${firstDate} to ${lastDate})`);

  out.push("Monthly cadence:");
  for (const mk of Array.from(byMonth.keys()).sort()) {
    const m = byMonth.get(mk)!;
    const hours = (m.minutes / 60).toFixed(1);
    const avgWk = (m.minutes / 60 / Math.max(1, m.weeks.size)).toFixed(1);
    out.push(`  ${mk}: ${m.events} events (${m.allDay} all-day), ${hours}h timed meetings (~${avgWk}h/active week)`);
  }

  const busiestWeeks = Array.from(byWeek.entries())
    .sort((a, b) => b[1].minutes - a[1].minutes || b[1].events - a[1].events)
    .slice(0, 4);
  if (busiestWeeks.length > 0) {
    out.push(
      "Busiest weeks: " +
        busiestWeeks
          .map(([wk, w]) => `${wk} (around ${w.startDate}: ${(w.minutes / 60).toFixed(1)}h across ${w.events} events)`)
          .join("; "),
    );
  }

  const topRecurring = Array.from(recurringTitles.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  if (topRecurring.length > 0) {
    out.push("Recurring series: " + topRecurring.map(([title, n]) => `${title} (${n}x)`).join(", "));
  }

  // Select representative dated lines across every month + longest meetings + all-day milestones.
  const picked = new Set<number>();
  const monthBuckets = new Map<string, number[]>();
  events.forEach((ev, idx) => {
    const mk = ev.start.slice(0, 7);
    const list = monthBuckets.get(mk) ?? [];
    list.push(idx);
    monthBuckets.set(mk, list);
    if (ev.allDay || ev.durationMin >= 120) picked.add(idx);
  });

  for (const indices of monthBuckets.values()) {
    picked.add(indices[0]!);
    if (indices.length > 2) picked.add(indices[Math.floor(indices.length / 2)]!);
    if (indices.length > 1) picked.add(indices[indices.length - 1]!);
  }

  const step = Math.max(1, Math.floor(events.length / 22));
  for (let i = 0; i < events.length; i += step) picked.add(i);

  out.push("Verbatim calendar lines (cite with locator kind='date' and YYYY-MM-DD):");
  const headerStr = out.join("\n");
  let used = headerStr.length;
  const sampleLines: string[] = [];

  for (const idx of Array.from(picked).sort((a, b) => a - b)) {
    const line = src.lines[idx];
    if (!line) continue;
    const formatted = `[date ${line.slice(0, 10)}] ${line}`;
    if (used + formatted.length + 1 > maxChars) break;
    sampleLines.push(formatted);
    used += formatted.length + 1;
  }

  return `${headerStr}\n${sampleLines.join("\n")}`;
}
