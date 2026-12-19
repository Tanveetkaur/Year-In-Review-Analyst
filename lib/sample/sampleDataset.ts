import type { AllowedExt } from "@/types/corpus";

export interface SampleFileSpec {
  fileName: string;
  ext: AllowedExt;
  mime: string;
  isPrivate: boolean;
  content: string;
}

export const SAMPLE_DATASET: readonly SampleFileSpec[] = [
  {
    fileName: "2025-work-journal.md",
    ext: "md",
    mime: "text/markdown",
    isPrivate: false,
    content: `# 2025 Work & Focus Journal

## January 2025
2025-01-08: Kicked off the Atlas v1 migration with clear architecture goals and 18h/week of protected morning deep work.
2025-01-22: Kept side-projects down to one prototype; energy stayed steady around 7/10 all month.

## February 2025
2025-02-11: Winter backlog dragged as three parallel requests landed at once (billing hotfix, SSO audit, Atlas schema).
2025-02-25: Context switching cut deep work to 9h/week. Missed our internal beta date by ten days — clear warning sign on WIP limits.

## March 2025
2025-03-08: Shipped Atlas v1 milestone to 100% of production workspaces with zero severity-1 regressions!
2025-03-21: Team celebration lunch and clean post-launch cleanup sprint. Huge confidence boost after February's crunch.

## April 2025
2025-04-14: Started Q2 reliability roadmap. Protected Tue-Thu 09:00-12:00 focus blocks and closed 14 tech-debt tickets.
2025-04-28: Steady cadence, though cross-timezone syncs with partner teams crept up late in the month.

## May 2025
2025-05-12: Completed the observability workshop — last time I used the annual learning budget this year.
2025-05-27: Balanced delivery on query caching; cut p95 API latency from 420ms to 165ms.

## June 2025
2025-06-10: Mid-year planning pulled me into back-to-back review decks while still owning on-call triage.
2025-06-24: Mixed month: shipped the webhook retry queue, but skipped two weekly reviews and felt scattered.

## July 2025
2025-07-07: Reset calendar boundaries before Q3 build: declined four recurring status meetings in favor of async updates.
2025-07-23: Deep focus returned; drafted and validated the Horizon real-time sync spec ahead of schedule.

## August 2025
2025-08-11: Highest flow month of 2025. Averaged 22h/week of uninterrupted build time on Horizon sync engine.
2025-08-26: Merged core conflict-free replication pipeline with 96% test coverage; ended days energized instead of drained.

## September 2025
2025-09-15: Horizon Q3 launch shipped on schedule! Early customer adoption hit 1,400 active workspaces in week one.
2025-09-29: Proud of the launch, though I jumped straight into Q4 customer escalations with zero post-launch cool-down.

## October 2025
2025-10-14: Brutal stretch — 33h/week in meetings, post-launch customer triage, AND our apartment move on Oct 18-20.
2025-10-28: Deep work collapsed to 4h/week. Stopped logging workouts completely and ordered late takeout almost every night.

## November 2025
2025-11-10: Reinstated a hard 15h/week meeting cap and handed off tier-1 launch triage to a rotating weekly schedule.
2025-11-24: Energy recovering steadily; closed the Q4 batch-export feature without weekend work.

## December 2025
2025-12-08: Clean year-end wrap-up, runbooks documented, and Q1 handoffs reviewed early.
2025-12-16: Looking back, every slump followed uncapped parallel commitments or skipping a cool-down after a major launch.
`,
  },
  {
    fileName: "2025-calendar.ics",
    ext: "ics",
    mime: "text/calendar",
    isPrivate: false,
    content: `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Year-in-Review Analyst//Sample 2025//EN
BEGIN:VEVENT
DTSTART:20250109T090000
DTEND:20250109T120000
RRULE:FREQ=WEEKLY
SUMMARY:Deep Work: Atlas Architecture
END:VEVENT
BEGIN:VEVENT
DTSTART:20250115T100000
DTEND:20250115T103000
RRULE:FREQ=WEEKLY
SUMMARY:Core Team Weekly Sync
END:VEVENT
BEGIN:VEVENT
DTSTART:20250212T130000
DTEND:20250212T153000
SUMMARY:Emergency Billing + SSO Prioritization War Room
END:VEVENT
BEGIN:VEVENT
DTSTART:20250219T140000
DTEND:20250219T163000
SUMMARY:Atlas Beta Slip Triage & Scope Cut
END:VEVENT
BEGIN:VEVENT
DTSTART;VALUE=DATE:20250308
SUMMARY:Milestone: Atlas v1 Production Launch
END:VEVENT
BEGIN:VEVENT
DTSTART:20250314T120000
DTEND:20250314T133000
SUMMARY:Atlas v1 Launch Celebration & Retro
END:VEVENT
BEGIN:VEVENT
DTSTART:20250415T090000
DTEND:20250415T120000
RRULE:FREQ=WEEKLY
SUMMARY:Protected Focus Block (Reliability)
END:VEVENT
BEGIN:VEVENT
DTSTART:20250512T093000
DTEND:20250512T123000
SUMMARY:Distributed Tracing & Observability Workshop
END:VEVENT
BEGIN:VEVENT
DTSTART:20250611T100000
DTEND:20250611T123000
SUMMARY:Mid-Year Roadmap Deck Review
END:VEVENT
BEGIN:VEVENT
DTSTART:20250618T150000
DTEND:20250618T170000
SUMMARY:On-Call Escalation Handoff & Status Sync
END:VEVENT
BEGIN:VEVENT
DTSTART:20250708T090000
DTEND:20250708T120000
RRULE:FREQ=WEEKLY
SUMMARY:Deep Work: Horizon Sync Spec
END:VEVENT
BEGIN:VEVENT
DTSTART:20250812T090000
DTEND:20250812T130000
SUMMARY:Horizon Sync Engine Core Build Block
END:VEVENT
BEGIN:VEVENT
DTSTART:20250821T090000
DTEND:20250821T130000
SUMMARY:Horizon Replication Benchmark & Load Test
END:VEVENT
BEGIN:VEVENT
DTSTART;VALUE=DATE:20250915
SUMMARY:Milestone: Horizon Q3 GA Launch
END:VEVENT
BEGIN:VEVENT
DTSTART:20251013T090000
DTEND:20251013T120000
SUMMARY:Enterprise Escalation Bridge & Executive Readout
END:VEVENT
BEGIN:VEVENT
DTSTART:20251014T130000
DTEND:20251014T163000
SUMMARY:Back-to-Back Customer Triage & Q4 Re-plan
END:VEVENT
BEGIN:VEVENT
DTSTART:20251016T093000
DTEND:20251016T130000
SUMMARY:Cross-Org Dependency Marathon
END:VEVENT
BEGIN:VEVENT
DTSTART;VALUE=DATE:20251018
SUMMARY:Apartment Move Weekend
END:VEVENT
BEGIN:VEVENT
DTSTART:20251111T090000
DTEND:20251111T120000
RRULE:FREQ=WEEKLY
SUMMARY:Restored Morning Focus Block (Meeting Cap Active)
END:VEVENT
BEGIN:VEVENT
DTSTART:20251210T100000
DTEND:20251210T113000
SUMMARY:2025 Architecture Wrap-Up & 2026 Q1 Handoff
END:VEVENT
END:VCALENDAR
`,
  },
  {
    fileName: "2025-activity-spend.csv",
    ext: "csv",
    mime: "text/csv",
    isPrivate: false,
    content: `date,category,amount_usd,focus_hours,workouts,notes
2025-01-17,Learning,49.00,18.5,4,Systems design book & steady morning blocks
2025-01-31,Dining,62.00,17.0,4,Normal weekday routine
2025-02-14,Takeout,148.00,9.5,2,Late nights juggling three parallel projects
2025-02-28,Takeout,164.00,8.5,1,Skipped gym during Atlas beta crunch
2025-03-14,Celebration,95.00,19.0,4,Atlas v1 launch week recovery
2025-04-18,Equipment,120.00,18.0,4,Ergonomic keyboard upgrade; focus steady
2025-05-12,Learning,240.00,19.5,4,Observability workshop (last learning spend of 2025)
2025-06-20,Takeout,132.00,12.5,2,Mid-year planning + on-call overlap
2025-07-25,Dining,58.00,20.0,4,Declined status meetings; async cadence working
2025-08-22,Dining,54.00,22.5,5,Peak deep-work flow on Horizon sync engine
2025-09-19,Celebration,88.00,18.0,3,Horizon GA shipped; skipped cool-down week
2025-10-15,Takeout,245.00,4.5,0,33h meeting week + customer triage + apartment move
2025-10-29,Takeout,268.00,4.0,0,Zero workouts logged in October; late-night delivery spike
2025-11-21,Dining,74.00,16.5,2,15h meeting cap restored; workouts still low
2025-12-12,Dining,68.00,17.5,1,Year-end handoffs clean; fitness habit not yet rebuilt
`,
  },
  {
    fileName: "team-retros-2025.json",
    ext: "json",
    mime: "application/json",
    isPrivate: false,
    content: JSON.stringify(
      {
        year: 2025,
        annualLearningBudgetUsd: 1000,
        learningBudgetUsedUsd: 289,
        retros: [
          {
            quarter: "Q1",
            highlight: "Atlas v1 launched Mar 8 with zero Sev-1 incidents.",
            friction: "February WIP spike (3 simultaneous tracks) caused a 10-day beta slip.",
            agreedRule: "Cap active parallel initiatives per engineer at 2.",
          },
          {
            quarter: "Q2",
            highlight: "Cut p95 API latency from 420ms to 165ms.",
            friction: "Planning decks overlapped with primary on-call rotation in June.",
            agreedRule: "Separate roadmap authoring weeks from primary on-call duty.",
          },
          {
            quarter: "Q3",
            highlight: "Horizon GA reached 1,400 active workspaces in week 1 after August deep-work streak.",
            friction: "No post-launch buffer scheduled after Sep 15 GA.",
            agreedRule: "Mandate a 1-week cool-down and bug-fix rotation after every tier-1 launch.",
          },
          {
            quarter: "Q4",
            highlight: "Restored 15h/week meeting cap in November and delivered batch export cleanly.",
            friction: "October meeting load exceeded 32h/week; unused $711 learning budget and zero workouts since October.",
            agreedRule: "Audit recurring meetings every quarter and schedule Q1 learning days up front.",
          },
        ],
      },
      null,
      2,
    ),
  },
  {
    fileName: "personal-health-notes.txt",
    ext: "txt",
    mime: "text/plain",
    isPrivate: true,
    content: `PRIVATE PERSONAL NOTES — DO NOT SHARE PUBLICLY
2025-02-20: Spoke with Dr. Meera Patel (dr.patel@clinic-example.org, +1 (415) 555-0198) about tension headaches during the February deadline crunch.
2025-06-22: Sleep dropped below six hours four nights in a row when on-call pager alerts coincided with mid-year review slides.
2025-10-19: Completely depleted during the apartment move and post-launch triage; promised myself I will never stack a family move on top of an unbuffered launch week again.
2025-11-16: Follow-up check-in at https://patient.clinic-example.org/portal with @mindful_coach — resting heart rate normalized once morning boundaries returned.
`,
  },
];
