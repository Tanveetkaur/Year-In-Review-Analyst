import { describe, expect, it } from "vitest";
import {
  enforceMonthEvidence,
  scoreCoverage,
  scoreEvidence,
  verifyCitations,
} from "@/lib/validation/citations";
import { analysisOutputSchema, modelCitationSchema } from "@/lib/validation/schemas";
import type { ParsedSource } from "@/types/corpus";

const SOURCES: ParsedSource[] = [
  {
    id: "j1",
    fileName: "journal.md",
    kind: "markdown",
    locator: "line",
    isPrivate: false,
    lines: [
      "# March",
      "2025-03-08: Shipped Atlas v1 milestone with zero regressions.",
      "2025-10-14: Deep work collapsed to 4h/week during escalation marathon.",
    ],
  },
  {
    id: "c1",
    fileName: "calendar.ics",
    kind: "calendar",
    locator: "date",
    isPrivate: false,
    lines: [
      "2025-03-08 (all day) · Milestone: Atlas v1 Production Launch",
      "2025-10-14 13:00 · Back-to-Back Customer Triage (210 min)",
    ],
  },
];

describe("citation schema & verification", () => {
  it("accepts valid model output shapes and rejects invalid citation shapes in Zod", () => {
    expect(
      modelCitationSchema.safeParse({
        sourceId: "j1",
        locator: { kind: "line", value: "2" },
        snippet: "Shipped Atlas v1 milestone",
      }).success,
    ).toBe(true);

    expect(
      modelCitationSchema.safeParse({
        sourceId: "",
        locator: { kind: "page", value: "1" },
        snippet: "",
      }).success,
    ).toBe(false);

    const sampleAnalysis = analysisOutputSchema.safeParse({
      headline: "High-output launches punctuated by October overload",
      overview: "Strong Q1 and Q3 launches.",
      coverageNote: "Full 12-month coverage.",
      kpis: [{ label: "Launches", value: "2", detail: "Atlas + Horizon" }],
      findings: [
        {
          category: "pattern",
          title: "Unbuffered launches led to fatigue",
          insight: "October meetings spiked.",
          caveat: "",
          citations: [
            {
              sourceId: "j1",
              locator: { kind: "line", value: "3" },
              snippet: "Deep work collapsed to 4h/week",
            },
          ],
        },
      ],
      months: [
        {
          month: 3,
          tone: "celebrate",
          energy: 8.5,
          note: "Atlas v1 shipped",
          citations: [
            {
              sourceId: "c1",
              locator: { kind: "date", value: "2025-03-08" },
              snippet: "Atlas v1 Production Launch",
            },
          ],
        },
      ],
    });
    expect(sampleAnalysis.success).toBe(true);
  });

  it("verifies real snippets, corrects off-by-one line numbers, and drops fabricated quotes", () => {
    const { valid, dropped } = verifyCitations(
      [
        // Exact line match
        {
          sourceId: "j1",
          locator: { kind: "line", value: "2" },
          snippet: "Shipped Atlas v1 milestone with zero regressions",
        },
        // Wrong line number (line 99), but real quote on line 3 -> auto-corrected to "3"!
        {
          sourceId: "j1",
          locator: { kind: "line", value: "99" },
          snippet: "Deep work collapsed to 4h/week",
        },
        // Valid calendar date citation
        {
          sourceId: "c1",
          locator: { kind: "date", value: "2025-03-08" },
          snippet: "Atlas v1 Production Launch",
        },
        // Fabricated quote -> dropped
        {
          sourceId: "j1",
          locator: { kind: "line", value: "2" },
          snippet: "This sentence never existed in the journal",
        },
        // Wrong date on calendar -> dropped
        {
          sourceId: "c1",
          locator: { kind: "date", value: "2025-05-01" },
          snippet: "Atlas v1 Production Launch",
        },
        // Unknown source -> dropped
        {
          sourceId: "ghost-file",
          locator: { kind: "line", value: "1" },
          snippet: "Shipped Atlas v1",
        },
      ],
      SOURCES,
    );

    expect(valid).toHaveLength(3);
    expect(dropped).toBe(3);
    expect(valid[0]?.fileName).toBe("journal.md");
    expect(valid[1]?.locator.value).toBe("3");
    expect(valid[2]?.locator).toEqual({ kind: "date", value: "2025-03-08" });
  });

  it("computes evidence strength from verified citations and downgrades unbacked month tones", () => {
    const citeA = {
      sourceId: "j1",
      fileName: "journal.md",
      locator: { kind: "line" as const, value: "2" },
      snippet: "Shipped Atlas v1",
    };
    const citeA2 = {
      sourceId: "j1",
      fileName: "journal.md",
      locator: { kind: "line" as const, value: "3" },
      snippet: "Deep work collapsed",
    };
    const citeB = {
      sourceId: "c1",
      fileName: "calendar.ics",
      locator: { kind: "date" as const, value: "2025-03-08" },
      snippet: "Atlas v1 Production Launch",
    };

    expect(scoreEvidence([])).toBe("thin");
    expect(scoreEvidence([citeA])).toBe("thin");
    expect(scoreEvidence([citeA, citeA2])).toBe("moderate");
    expect(scoreEvidence([citeA, citeA2, citeB])).toBe("strong");

    expect(scoreCoverage(["strong", "strong", "moderate"])).toBe("strong");
    expect(scoreCoverage(["thin", "thin", "moderate"])).toBe("thin");

    const downgraded = enforceMonthEvidence({
      month: 4,
      tone: "celebrate",
      energy: 9.1,
      note: "Unverified praise",
      citations: [],
    });
    expect(downgraded.tone).toBe("insufficient");
    expect(downgraded.energy).toBeNull();
  });
});
