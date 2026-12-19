import type { LocatorKind } from "./corpus";

export interface Citation {
  sourceId: string;
  /** Filled in by the server from the corpus — never trusted from the model. */
  fileName: string;
  locator: { kind: LocatorKind; value: string };
  snippet: string;
}

export type FindingCategory = "pattern" | "turning_point" | "blind_spot";
export type EvidenceStrength = "strong" | "moderate" | "thin";
export type FindingStatus = "pending" | "accepted" | "rejected";

export interface FindingRevision {
  title: string;
  insight: string;
  verdict: ChallengeVerdict;
  reason: string;
}

export interface Finding {
  id: string;
  category: FindingCategory;
  title: string;
  insight: string;
  caveat: string;
  citations: Citation[];
  evidenceStrength: EvidenceStrength;
  status: FindingStatus;
  revisions: FindingRevision[];
}

export const MONTH_TONES = ["celebrate", "thriving", "steady", "mixed", "setback", "tough", "insufficient"] as const;
export type MonthTone = (typeof MONTH_TONES)[number];

export interface MonthReview {
  /** 1–12 */
  month: number;
  tone: MonthTone;
  /** 0–10 relative energy / momentum score, `null` when unknown. */
  energy: number | null;
  note: string;
  citations: Citation[];
  userAdjusted?: boolean;
}

export interface Kpi {
  label: string;
  value: string;
  detail: string;
}

export interface Analysis {
  headline: string;
  overview: string;
  evidenceCoverage: EvidenceStrength;
  coverageNote: string;
  kpis: Kpi[];
  findings: Finding[];
  months: MonthReview[];
  /** Number of citations the server dropped because they could not be verified. */
  droppedCitations: number;
}

export type ChallengeVerdict = "revised" | "upheld" | "withdrawn";

export interface ThreadTurn {
  id: string;
  role: "user" | "analyst";
  text: string;
  citations?: Citation[];
  targetFindingId?: string;
  targetMonth?: number;
  verdict?: ChallengeVerdict;
  before?: string;
  after?: string;
}

export interface PlanItem {
  title: string;
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  why: string;
  findingIds: string[];
  firstStep: string;
  cadence: string;
  successSignal: string;
}

export interface YearPlan {
  items: PlanItem[];
  basedOn: number;
}

export interface StorySection {
  heading: string;
  body: string;
  citations: Citation[];
}

export interface Story {
  title: string;
  intro: string;
  sections: StorySection[];
  months: MonthReview[];
  closing: string;
  locale: string;
  excluded: { id: string; fileName: string }[];
  redactions: number;
}
