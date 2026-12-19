import { describe, expect, it } from "vitest";
import { wrapUntrustedSource } from "@/lib/ai/delimiters";
import { assertNoPrivate } from "@/lib/privacy/assertNoPrivate";
import { filterCorpus } from "@/lib/privacy/filterCorpus";
import { redactPii } from "@/lib/privacy/redact";
import { condenseCorpus } from "@/lib/summarize/budget";
import type { ParsedSource } from "@/types/corpus";
import type { Story } from "@/types/findings";

const PUBLIC_JOURNAL: ParsedSource = {
  id: "pub-1",
  fileName: "journal.md",
  kind: "markdown",
  locator: "line",
  isPrivate: false,
  lines: [
    "2025-03-08: Shipped Atlas v1 with @alex_dev and ops@company.example.com.",
    "2025-08-14: Follow-up notes at https://internal.example.com/retro/q3 or +1 (415) 555-0142.",
  ],
};

const PRIVATE_NOTES: ParsedSource = {
  id: "priv-1",
  fileName: "therapy-notes.txt",
  kind: "text",
  locator: "line",
  isPrivate: true,
  lines: [
    "2025-10-19: Completely depleted during the apartment move and post-launch triage week in October.",
    "Doctor contact: dr.patel@clinic-example.org",
  ],
};

const PASTED_CONTEXT: ParsedSource = {
  id: "pasted-context",
  fileName: "Pasted Context",
  kind: "context",
  locator: "line",
  isPrivate: false,
  lines: ["Confidential salary negotiation note for Q4 review."],
};

describe("deterministic privacy filtering", () => {
  it("always excludes private-flagged files even when Privacy Shield is OFF", () => {
    const res = filterCorpus([PUBLIC_JOURNAL, PRIVATE_NOTES, PASTED_CONTEXT], {
      privacyShield: false,
    });

    expect(res.sources.map((s) => s.id)).toEqual(["pub-1", "pasted-context"]);
    expect(res.excluded).toEqual([{ id: "priv-1", fileName: "therapy-notes.txt" }]);
    expect(res.redactions).toBe(0);
  });

  it("excludes pasted context and deterministically redacts PII when Privacy Shield is ON", () => {
    const first = filterCorpus([PUBLIC_JOURNAL, PRIVATE_NOTES, PASTED_CONTEXT], {
      privacyShield: true,
    });
    const second = filterCorpus([PUBLIC_JOURNAL, PRIVATE_NOTES, PASTED_CONTEXT], {
      privacyShield: true,
    });

    expect(first).toEqual(second);
    expect(first.sources.map((s) => s.id)).toEqual(["pub-1"]);
    expect(first.excluded.map((e) => e.id)).toEqual(["priv-1", "pasted-context"]);
    expect(first.redactions).toBe(4);

    const promptString = condenseCorpus(first.sources).map(wrapUntrustedSource).join("\n");
    expect(promptString).not.toContain("therapy-notes.txt");
    expect(promptString).not.toContain("Completely depleted during the apartment move");
    expect(promptString).not.toContain("Confidential salary negotiation");
    expect(promptString).not.toContain("ops@company.example.com");
    expect(promptString).not.toContain("https://internal.example.com");
    expect(promptString).not.toContain("415) 555-0142");
    expect(promptString).not.toContain("@alex_dev");
    // ISO dates must NOT be mistaken for phone numbers!
    expect(promptString).toContain("2025-03-08");
    expect(promptString).toContain("2025-08-14");
  });

  it("assertNoPrivate strips leaked private citations, filenames, 8+ word excerpts, and downgrades unbacked months", () => {
    const draft: Story = {
      title: "My 2025 Story referencing therapy-notes.txt",
      intro:
        "In October I felt Completely depleted during the apartment move and post-launch triage week in October.",
      sections: [
        {
          heading: "October Reset",
          body: "Reach me at leak@example.org for details.",
          citations: [
            {
              sourceId: "priv-1",
              fileName: "therapy-notes.txt",
              locator: { kind: "line", value: "1" },
              snippet: "Completely depleted",
            },
            {
              sourceId: "pub-1",
              fileName: "journal.md",
              locator: { kind: "line", value: "1" },
              snippet: "Shipped Atlas v1",
            },
          ],
        },
      ],
      months: [
        {
          month: 10,
          tone: "tough",
          energy: 2.5,
          note: "Backed only by private citation",
          citations: [
            {
              sourceId: "priv-1",
              fileName: "therapy-notes.txt",
              locator: { kind: "line", value: "1" },
              snippet: "Completely depleted",
            },
          ],
        },
      ],
      closing: "Onward to 2026.",
      locale: "en",
      excluded: [{ id: "priv-1", fileName: "therapy-notes.txt" }],
      redactions: 0,
    };

    const clean = assertNoPrivate(draft, {
      privateRefs: [{ id: "priv-1", fileName: "therapy-notes.txt" }],
      privateSources: [PRIVATE_NOTES],
      privacyShield: true,
    });

    expect(clean.title).not.toContain("therapy-notes.txt");
    expect(clean.intro).not.toContain("Completely depleted during the apartment move");
    expect(clean.sections[0]?.body).not.toContain("leak@example.org");
    expect(clean.sections[0]?.citations).toHaveLength(1);
    expect(clean.sections[0]?.citations[0]?.sourceId).toBe("pub-1");

    // Month 10 lost its only citation (which was private), so it must downgrade to insufficient!
    expect(clean.months[0]?.tone).toBe("insufficient");
    expect(clean.months[0]?.energy).toBeNull();
    expect(clean.redactions).toBeGreaterThanOrEqual(3);
  });

  it("redactPii leaves ISO dates intact while redacting emails, URLs, phones, and handles", () => {
    const sample = "2025-10-14: Ping @team_lead at lead@acme.io or +1-555-234-5678 see https://acme.io/doc";
    const res = redactPii(sample);
    expect(res.count).toBe(4);
    expect(res.text).toContain("2025-10-14");
    expect(res.text).not.toContain("lead@acme.io");
    expect(res.text).not.toContain("555-234-5678");
  });
});
