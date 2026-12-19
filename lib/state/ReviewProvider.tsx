"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ParseError } from "@/lib/errors";
import { useT } from "@/lib/i18n/useT";
import type { Locale } from "@/lib/i18n/I18nProvider";
import { CLIENT_PARSEABLE, parseContent } from "@/lib/parsers";
import { toLines } from "@/lib/parsers/text";
import { filterCorpus } from "@/lib/privacy/filterCorpus";
import { SAMPLE_DATASET } from "@/lib/sample/sampleDataset";
import {
  LIMITS,
  validateBatch,
  validateFileBytes,
  validateFileMeta,
  type FileErrorCode,
} from "@/lib/validation/files";
import type { ApiErrorBody } from "@/types/api";
import type { AllowedExt, Mode, ParsedSource } from "@/types/corpus";
import type {
  Analysis,
  ChallengeVerdict,
  Citation,
  Finding,
  FindingStatus,
  MonthTone,
  Story,
  ThreadTurn,
  YearPlan,
} from "@/types/findings";

export type UploadStatus = "validating" | "parsing" | "ready" | "error";

export interface UploadItem {
  id: string;
  fileName: string;
  size: number;
  ext: string;
  isPrivate: boolean;
  status: UploadStatus;
  errorCode?: FileErrorCode | "parse_failed";
  errorParams?: Record<string, string | number>;
  parsed?: Omit<ParsedSource, "id" | "fileName" | "isPrivate">;
  rawFile?: File;
}

export type ChallengeTarget =
  | { kind: "finding"; findingId: string }
  | { kind: "month"; month: number }
  | null;

export interface FlowBusyState {
  analyze: boolean;
  analyzePhase: 1 | 2 | 3;
  ask: boolean;
  plan: boolean;
  story: boolean;
}

export interface FlowErrors {
  analyze: string | null;
  ask: string | null;
  plan: string | null;
  story: string | null;
}

export interface ReviewContextValue {
  items: UploadItem[];
  totalBytes: number;
  mode: Mode;
  setMode: (mode: Mode) => void;
  pastedContext: string;
  setPastedContext: (val: string) => void;
  initialQuestion: string;
  setInitialQuestion: (val: string) => void;
  privacyShield: boolean;
  setPrivacyShield: (val: boolean) => void;
  storyIncludeEmoji: boolean;
  setStoryIncludeEmoji: (val: boolean) => void;

  readySources: ParsedSource[];
  analysis: Analysis | null;
  acceptedFindings: Finding[];
  planFindings: Finding[];
  thread: ThreadTurn[];
  challengeTarget: ChallengeTarget;
  setChallengeTarget: (target: ChallengeTarget) => void;
  plan: YearPlan | null;
  story: Story | null;

  busy: FlowBusyState;
  errors: FlowErrors;
  clearError: (flow: keyof FlowErrors) => void;
  liveMessage: string;
  announce: (msg: string) => void;

  addFiles: (files: FileList | File[]) => Promise<void>;
  retryFile: (id: string) => Promise<void>;
  removeFile: (id: string) => void;
  toggleFilePrivate: (id: string) => void;
  loadSampleDataset: () => Promise<void>;

  analyzeYear: (opts?: { force?: boolean }) => Promise<boolean>;
  setFindingStatus: (findingId: string, status: FindingStatus) => void;
  sendAsk: (message: string) => Promise<boolean>;
  generatePlan: (opts?: { force?: boolean }) => Promise<boolean>;
  generateStory: (overrideLocale?: Locale, opts?: { force?: boolean }) => Promise<boolean>;
  resetAll: () => void;
}

const SESSION_STORAGE_KEY = "yir-session-v1";

interface PersistedSession {
  items: Array<Omit<UploadItem, "rawFile">>;
  mode: Mode;
  pastedContext: string;
  initialQuestion: string;
  privacyShield: boolean;
  storyIncludeEmoji: boolean;
  analysis: Analysis | null;
  thread: ThreadTurn[];
  plan: YearPlan | null;
  story: Story | null;
  lastAnalyzeKey: string | null;
  lastPlanKey: string | null;
  storyByKey: Record<string, Story>;
}

const ReviewContext = createContext<ReviewContextValue | null>(null);

async function hashBytes(bytes: Uint8Array): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const digest = await crypto.subtle.digest("SHA-256", copy.buffer);
    return Array.from(new Uint8Array(digest))
      .slice(0, 16)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  let h = 2166136261;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i]!;
    h = Math.imul(h, 16777619);
  }
  return `fnv-${(h >>> 0).toString(16)}-${bytes.length}`;
}

async function readApiError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as Partial<ApiErrorBody>;
    if (data?.error?.message) return data.error.message;
  } catch {
    // Ignore non-JSON body.
  }
  return `Request failed (HTTP ${res.status})`;
}

export function ReviewProvider({ children }: { children: React.ReactNode }) {
  const { locale, t } = useT();

  const [items, setItems] = useState<UploadItem[]>([]);
  const [mode, setMode] = useState<Mode>("personal");
  const [pastedContext, setPastedContextState] = useState("");
  const [initialQuestion, setInitialQuestionState] = useState("");
  const [privacyShield, setPrivacyShield] = useState(true);
  const [storyIncludeEmoji, setStoryIncludeEmoji] = useState(true);

  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [thread, setThread] = useState<ThreadTurn[]>([]);
  const [challengeTarget, setChallengeTarget] = useState<ChallengeTarget>(null);
  const [plan, setPlan] = useState<YearPlan | null>(null);
  const [story, setStory] = useState<Story | null>(null);

  const [busy, setBusy] = useState<FlowBusyState>({
    analyze: false,
    analyzePhase: 1,
    ask: false,
    plan: false,
    story: false,
  });
  const [errors, setErrors] = useState<FlowErrors>({
    analyze: null,
    ask: null,
    plan: null,
    story: null,
  });
  const [liveMessage, setLiveMessage] = useState("");

  // In-memory SHA-256 parse cache so re-runs never re-parse unchanged files.
  const parseCacheRef = useRef<Map<string, Omit<ParsedSource, "id" | "fileName" | "isPrivate">>>(new Map());
  // Client/session AI response caches keyed by deterministic input signatures.
  const lastAnalyzeKeyRef = useRef<string | null>(null);
  const lastPlanKeyRef = useRef<string | null>(null);
  const storyCacheRef = useRef<Record<string, Story>>({});
  const hydratedRef = useRef(false);
  const nextIdRef = useRef(1);
  const itemsRef = useRef<UploadItem[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<PersistedSession>;
      if (Array.isArray(saved.items)) setItems(saved.items);
      if (saved.mode === "personal" || saved.mode === "team") setMode(saved.mode);
      if (typeof saved.pastedContext === "string") setPastedContextState(saved.pastedContext);
      if (typeof saved.initialQuestion === "string") setInitialQuestionState(saved.initialQuestion);
      if (typeof saved.privacyShield === "boolean") setPrivacyShield(saved.privacyShield);
      if (typeof saved.storyIncludeEmoji === "boolean") setStoryIncludeEmoji(saved.storyIncludeEmoji);
      if (saved.analysis) setAnalysis(saved.analysis);
      if (Array.isArray(saved.thread)) setThread(saved.thread);
      if (saved.plan) setPlan(saved.plan);
      if (saved.story) setStory(saved.story);
      if (typeof saved.lastAnalyzeKey === "string") lastAnalyzeKeyRef.current = saved.lastAnalyzeKey;
      if (typeof saved.lastPlanKey === "string") lastPlanKeyRef.current = saved.lastPlanKey;
      if (saved.storyByKey && typeof saved.storyByKey === "object") storyCacheRef.current = saved.storyByKey;
    } catch {
      // Ignore corrupt or blocked sessionStorage.
    }
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      const payload: PersistedSession = {
        items: items.map(({ rawFile: _unused, ...rest }) => {
          void _unused;
          return rest;
        }),
        mode,
        pastedContext,
        initialQuestion,
        privacyShield,
        storyIncludeEmoji,
        analysis,
        thread,
        plan,
        story,
        lastAnalyzeKey: lastAnalyzeKeyRef.current,
        lastPlanKey: lastPlanKeyRef.current,
        storyByKey: storyCacheRef.current,
      };
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore sessionStorage quota limits for very large uploads.
    }
  }, [items, mode, pastedContext, initialQuestion, privacyShield, storyIncludeEmoji, analysis, thread, plan, story]);

  const announce = useCallback((msg: string) => {
    setLiveMessage("");
    queueMicrotask(() => setLiveMessage(msg));
  }, []);

  const clearError = useCallback((flow: keyof FlowErrors) => {
    setErrors((prev) => ({ ...prev, [flow]: null }));
  }, []);

  const setPastedContext = useCallback((val: string) => {
    setPastedContextState(val.slice(0, LIMITS.maxContextChars));
  }, []);

  const setInitialQuestion = useCallback((val: string) => {
    setInitialQuestionState(val.slice(0, LIMITS.maxQuestionChars));
  }, []);

  const processSingleFile = useCallback(async (id: string, file: File) => {
    const meta = validateFileMeta({ name: file.name, size: file.size, type: file.type });
    if (!meta.ok) {
      setItems((prev) =>
        prev.map((it) =>
          it.id === id
            ? { ...it, status: "error", errorCode: meta.code, errorParams: meta.params }
            : it,
        ),
      );
      return;
    }

    const { ext } = meta;
    let bytes: Uint8Array;
    try {
      bytes = new Uint8Array(await file.arrayBuffer());
    } catch {
      setItems((prev) =>
        prev.map((it) =>
          it.id === id
            ? { ...it, status: "error", errorCode: "parse_failed", errorParams: { detail: "Unreadable file" } }
            : it,
        ),
      );
      return;
    }

    const sigCheck = validateFileBytes(ext, bytes);
    if (!sigCheck.ok) {
      setItems((prev) =>
        prev.map((it) =>
          it.id === id
            ? { ...it, status: "error", errorCode: sigCheck.code, errorParams: sigCheck.params }
            : it,
        ),
      );
      return;
    }

    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status: "parsing", ext } : it)));

    const hashKey = `${ext}:${await hashBytes(bytes)}`;
    const cached = parseCacheRef.current.get(hashKey);
    if (cached) {
      setItems((prev) =>
        prev.map((it) =>
          it.id === id
            ? { ...it, status: "ready", parsed: cached, errorCode: undefined, errorParams: undefined }
            : it,
        ),
      );
      return;
    }

    try {
      let parsed: Omit<ParsedSource, "id" | "fileName" | "isPrivate">;
      if (CLIENT_PARSEABLE.has(ext)) {
        const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
        parsed = parseContent(ext, text);
      } else {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/parse", { method: "POST", body: form });
        if (!res.ok) {
          throw new Error(await readApiError(res));
        }
        parsed = (await res.json()) as Omit<ParsedSource, "id" | "fileName" | "isPrivate">;
      }
      parseCacheRef.current.set(hashKey, parsed);
      setItems((prev) =>
        prev.map((it) =>
          it.id === id
            ? { ...it, status: "ready", parsed, errorCode: undefined, errorParams: undefined }
            : it,
        ),
      );
    } catch (err) {
      const detail = err instanceof ParseError || err instanceof Error ? err.message : "Parse error";
      setItems((prev) =>
        prev.map((it) =>
          it.id === id
            ? { ...it, status: "error", errorCode: "parse_failed", errorParams: { detail } }
            : it,
        ),
      );
    }
  }, []);

  const addFiles = useCallback(
    async (incomingList: FileList | File[]) => {
      const files = Array.from(incomingList);
      if (files.length === 0) return;

      const snapshot = itemsRef.current;
      let runningCount = snapshot.length;
      let runningBytes = snapshot.reduce((acc, it) => acc + it.size, 0);

      const newItems: UploadItem[] = [];
      const toParse: { id: string; file: File }[] = [];

      for (const file of files) {
        const id = `src-${nextIdRef.current++}`;
        const dot = file.name.lastIndexOf(".");
        const ext = dot === -1 ? "" : file.name.slice(dot + 1).toLowerCase();

        const batchErr = validateBatch({ count: runningCount, bytes: runningBytes }, { size: file.size });
        if (batchErr && !batchErr.ok) {
          newItems.push({
            id,
            fileName: file.name,
            size: file.size,
            ext,
            isPrivate: false,
            status: "error",
            errorCode: batchErr.code,
            errorParams: batchErr.params,
            rawFile: file,
          });
          continue;
        }

        runningCount++;
        runningBytes += file.size;
        newItems.push({
          id,
          fileName: file.name,
          size: file.size,
          ext,
          isPrivate: false,
          status: "validating",
          rawFile: file,
        });
        toParse.push({ id, file });
      }

      setItems((prev) => [...prev, ...newItems]);
      announce(t("live.filesAdded", { count: newItems.length }));

      await Promise.all(toParse.map(({ id, file }) => processSingleFile(id, file)));
    },
    [announce, processSingleFile, t],
  );

  const retryFile = useCallback(
    async (id: string) => {
      const target = itemsRef.current.find((it) => it.id === id);
      if (!target?.rawFile) return;
      setItems((prev) =>
        prev.map((it) =>
          it.id === id ? { ...it, status: "validating", errorCode: undefined, errorParams: undefined } : it,
        ),
      );
      await processSingleFile(id, target.rawFile);
    },
    [processSingleFile],
  );

  const removeFile = useCallback(
    (id: string) => {
      const target = itemsRef.current.find((it) => it.id === id);
      setItems((prev) => prev.filter((it) => it.id !== id));
      if (target) announce(t("live.fileRemoved", { name: target.fileName }));
    },
    [announce, t],
  );

  const toggleFilePrivate = useCallback((id: string) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, isPrivate: !it.isPrivate } : it)));
    setStory(null);
  }, []);

  const loadSampleDataset = useCallback(async () => {
    const sampleItems: UploadItem[] = [];
    for (const spec of SAMPLE_DATASET) {
      const id = `sample-${nextIdRef.current++}`;
      const bytes = new TextEncoder().encode(spec.content);
      const file = new File([bytes], spec.fileName, { type: spec.mime });
      const parsed = parseContent(spec.ext as AllowedExt, spec.content);
      const hashKey = `${spec.ext}:${await hashBytes(bytes)}`;
      parseCacheRef.current.set(hashKey, parsed);
      sampleItems.push({
        id,
        fileName: spec.fileName,
        size: bytes.byteLength,
        ext: spec.ext,
        isPrivate: spec.isPrivate,
        status: "ready",
        parsed,
        rawFile: file,
      });
    }
    setItems(sampleItems);
    setAnalysis(null);
    setThread([]);
    setPlan(null);
    setStory(null);
    announce(t("live.sampleLoaded"));
  }, [announce, t]);

  const totalBytes = useMemo(() => items.reduce((acc, it) => acc + it.size, 0), [items]);

  const readySources = useMemo<ParsedSource[]>(() => {
    const list: ParsedSource[] = [];
    for (const it of items) {
      if (it.status === "ready" && it.parsed) {
        list.push({
          id: it.id,
          fileName: it.fileName,
          isPrivate: it.isPrivate,
          ...it.parsed,
        });
      }
    }
    const trimmedContext = pastedContext.trim();
    if (trimmedContext !== "") {
      const lines = toLines(trimmedContext);
      if (lines.length > 0) {
        list.push({
          id: "pasted-context",
          fileName: "Pasted Context",
          kind: "context",
          locator: "line",
          isPrivate: false,
          lines,
        });
      }
    }
    return list;
  }, [items, pastedContext]);

  const acceptedFindings = useMemo(
    () => (analysis ? analysis.findings.filter((f) => f.status === "accepted") : []),
    [analysis],
  );

  // Allow building a Year-Ahead Plan directly from Insights without manually accepting first.
  const planFindings = useMemo(
    () =>
      acceptedFindings.length > 0
        ? acceptedFindings
        : analysis
          ? analysis.findings.filter((f) => f.status !== "rejected")
          : [],
    [acceptedFindings, analysis],
  );

  const analyzeYear = useCallback(async (opts?: { force?: boolean }): Promise<boolean> => {
    if (readySources.length === 0) return false;

    const analyzeKey = JSON.stringify({
      mode,
      locale,
      question: initialQuestion.trim(),
      sources: readySources.map((s) => [s.id, s.fileName, s.lines.length, s.lines[0] ?? "", s.isPrivate]),
    });

    if (!opts?.force && analysis && lastAnalyzeKeyRef.current === analyzeKey) {
      setErrors((e) => ({ ...e, analyze: null }));
      announce(t("live.analysisReady"));
      return true;
    }

    setBusy((b) => ({ ...b, analyze: true, analyzePhase: 1 }));
    setErrors((e) => ({ ...e, analyze: null }));
    announce(t("live.analyzing"));

    const t1 = setTimeout(() => setBusy((b) => (b.analyze ? { ...b, analyzePhase: 2 } : b)), 1400);
    const t2 = setTimeout(() => setBusy((b) => (b.analyze ? { ...b, analyzePhase: 3 } : b)), 3200);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          locale,
          question: initialQuestion.trim(),
          sources: readySources,
        }),
      });
      if (!res.ok) {
        throw new Error(await readApiError(res));
      }
      const data = (await res.json()) as Analysis;
      lastAnalyzeKeyRef.current = analyzeKey;
      lastPlanKeyRef.current = null;
      storyCacheRef.current = {};
      setAnalysis(data);
      setThread([]);
      setPlan(null);
      setStory(null);
      announce(t("live.analysisReady"));
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Analysis failed";
      setErrors((e) => ({ ...e, analyze: msg }));
      announce(t("live.error", { message: msg }));
      return false;
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      setBusy((b) => ({ ...b, analyze: false, analyzePhase: 1 }));
    }
  }, [analysis, announce, initialQuestion, locale, mode, readySources, t]);

  const setFindingStatus = useCallback((findingId: string, status: FindingStatus) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        findings: prev.findings.map((f) => (f.id === findingId ? { ...f, status } : f)),
      };
    });
  }, []);

  const sendAsk = useCallback(
    async (rawMessage: string): Promise<boolean> => {
      const message = rawMessage.trim();
      if (!message || !analysis || readySources.length === 0) return false;

      const target = challengeTarget;
      const targetFinding =
        target?.kind === "finding" ? analysis.findings.find((f) => f.id === target.findingId) : undefined;
      const targetMonthObj =
        target?.kind === "month" ? analysis.months.find((m) => m.month === target.month) : undefined;

      const userTurn: ThreadTurn = {
        id: `turn-${Date.now()}-u`,
        role: "user",
        text: message,
        targetFindingId: targetFinding?.id,
        targetMonth: targetMonthObj?.month,
      };
      setThread((prev) => [...prev, userTurn]);
      setBusy((b) => ({ ...b, ask: true }));
      setErrors((e) => ({ ...e, ask: null }));

      try {
        const res = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode,
            locale,
            message,
            sources: readySources,
            findings: analysis.findings.map((f) => ({
              id: f.id,
              category: f.category,
              title: f.title,
              insight: f.insight,
              citations: f.citations,
            })),
            targetFindingId: targetFinding?.id,
            targetMonth: targetMonthObj?.month,
            currentMonth: targetMonthObj
              ? { tone: targetMonthObj.tone, note: targetMonthObj.note }
              : undefined,
            history: thread.slice(-6).map((turn) => ({ role: turn.role, text: turn.text })),
          }),
        });
        if (!res.ok) {
          throw new Error(await readApiError(res));
        }
        const data = (await res.json()) as {
          answer: string;
          citations: Citation[];
          verdict: ChallengeVerdict | "none";
          verdictReason: string;
          revisedTitle?: string;
          revisedInsight?: string;
          revisedTone?: MonthTone;
          revisedNote?: string;
        };

        let beforeSnap: string | undefined;
        let afterSnap: string | undefined;

        if (targetFinding && data.verdict !== "none") {
          beforeSnap = `${targetFinding.title} — ${targetFinding.insight}`;
          const nextTitle =
            data.verdict === "revised" && data.revisedTitle ? data.revisedTitle : targetFinding.title;
          const nextInsight =
            (data.verdict === "revised" || data.verdict === "withdrawn") && data.revisedInsight
              ? data.revisedInsight
              : targetFinding.insight;
          afterSnap = `${nextTitle} — ${nextInsight}`;

          setAnalysis((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              findings: prev.findings.map((f) => {
                if (f.id !== targetFinding.id) return f;
                return {
                  ...f,
                  title: nextTitle,
                  insight: nextInsight,
                  status: data.verdict === "withdrawn" ? "rejected" : f.status,
                  citations: data.citations.length > 0 ? data.citations : f.citations,
                  revisions: [
                    ...f.revisions,
                    {
                      title: nextTitle,
                      insight: nextInsight,
                      verdict: data.verdict as ChallengeVerdict,
                      reason: data.verdictReason || data.answer,
                    },
                  ],
                };
              }),
            };
          });
        } else if (targetMonthObj && data.verdict !== "none") {
          beforeSnap = `${targetMonthObj.tone}: ${targetMonthObj.note}`;
          const nextTone = data.verdict === "revised" && data.revisedTone ? data.revisedTone : targetMonthObj.tone;
          const nextNote = data.verdict === "revised" && data.revisedNote ? data.revisedNote : targetMonthObj.note;
          afterSnap = `${nextTone}: ${nextNote}`;

          if (data.verdict === "revised") {
            setAnalysis((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                months: prev.months.map((m) =>
                  m.month === targetMonthObj.month
                    ? {
                        ...m,
                        tone: nextTone,
                        note: nextNote,
                        citations: data.citations.length > 0 ? data.citations : m.citations,
                        userAdjusted: true,
                      }
                    : m,
                ),
              };
            });
          }
        }

        const analystTurn: ThreadTurn = {
          id: `turn-${Date.now()}-a`,
          role: "analyst",
          text: data.answer,
          citations: data.citations,
          targetFindingId: targetFinding?.id,
          targetMonth: targetMonthObj?.month,
          verdict: data.verdict === "none" ? undefined : data.verdict,
          before: beforeSnap,
          after: afterSnap,
        };
        setThread((prev) => [...prev, analystTurn]);
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to answer question";
        setErrors((e) => ({ ...e, ask: msg }));
        announce(t("live.error", { message: msg }));
        return false;
      } finally {
        setBusy((b) => ({ ...b, ask: false }));
      }
    },
    [analysis, announce, challengeTarget, locale, mode, readySources, t, thread],
  );

  const generatePlan = useCallback(async (opts?: { force?: boolean }): Promise<boolean> => {
    if (planFindings.length === 0) return false;

    const planKey = JSON.stringify({
      mode,
      locale,
      accepted: planFindings.map((f) => [f.id, f.title, f.insight]),
    });

    if (!opts?.force && plan && lastPlanKeyRef.current === planKey) {
      setErrors((e) => ({ ...e, plan: null }));
      return true;
    }

    setBusy((b) => ({ ...b, plan: true }));
    setErrors((e) => ({ ...e, plan: null }));

    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          locale,
          acceptedFindings: planFindings.map((f) => ({
            id: f.id,
            category: f.category,
            title: f.title,
            insight: f.insight,
            citations: f.citations,
          })),
        }),
      });
      if (!res.ok) {
        throw new Error(await readApiError(res));
      }
      const data = (await res.json()) as YearPlan;
      lastPlanKeyRef.current = planKey;
      setPlan(data);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Plan generation failed";
      setErrors((e) => ({ ...e, plan: msg }));
      announce(t("live.error", { message: msg }));
      return false;
    } finally {
      setBusy((b) => ({ ...b, plan: false }));
    }
  }, [announce, locale, mode, plan, planFindings, t]);

  const generateStory = useCallback(
    async (overrideLocale?: Locale, opts?: { force?: boolean }): Promise<boolean> => {
      if (!analysis) return false;
      const targetLocale = overrideLocale ?? locale;

      // Deterministic client-side privacy filter BEFORE payload leaves the browser.
      const filtered = filterCorpus(readySources, { privacyShield });
      const storyKey = JSON.stringify({
        mode,
        locale: targetLocale,
        privacyShield,
        publicSources: filtered.sources.map((s) => [s.id, s.lines.length, s.lines[0] ?? ""]),
      });

      const cachedStory = storyCacheRef.current[storyKey];
      if (!opts?.force && cachedStory) {
        setStory(cachedStory);
        setErrors((e) => ({ ...e, story: null }));
        return true;
      }

      setBusy((b) => ({ ...b, story: true }));
      setErrors((e) => ({ ...e, story: null }));

      try {
        const publicIds = new Set(filtered.sources.map((s) => s.id));

        const publicFindings = analysis.findings
          .filter((f) => f.status !== "rejected")
          .map((f) => ({
            id: f.id,
            category: f.category,
            title: f.title,
            insight: f.insight,
            citations: f.citations.filter((c) => publicIds.has(c.sourceId)),
          }))
          .filter((f) => f.citations.length > 0);

        const res = await fetch("/api/story", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode,
            locale: targetLocale,
            includeEmoji: storyIncludeEmoji,
            privacyShield,
            sources: filtered.sources,
            findings: publicFindings,
            privateSources: filtered.excluded,
          }),
        });
        if (!res.ok) {
          throw new Error(await readApiError(res));
        }
        const data = (await res.json()) as Story;
        storyCacheRef.current[storyKey] = data;
        setStory(data);
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Story generation failed";
        setErrors((e) => ({ ...e, story: msg }));
        announce(t("live.error", { message: msg }));
        return false;
      } finally {
        setBusy((b) => ({ ...b, story: false }));
      }
    },
    [analysis, announce, locale, mode, privacyShield, readySources, storyIncludeEmoji, t],
  );

  const resetAll = useCallback(() => {
    setItems([]);
    setPastedContextState("");
    setInitialQuestionState("");
    setAnalysis(null);
    setThread([]);
    setChallengeTarget(null);
    setPlan(null);
    setStory(null);
    setErrors({ analyze: null, ask: null, plan: null, story: null });
    lastAnalyzeKeyRef.current = null;
    lastPlanKeyRef.current = null;
    storyCacheRef.current = {};
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const value = useMemo<ReviewContextValue>(
    () => ({
      items,
      totalBytes,
      mode,
      setMode,
      pastedContext,
      setPastedContext,
      initialQuestion,
      setInitialQuestion,
      privacyShield,
      setPrivacyShield,
      storyIncludeEmoji,
      setStoryIncludeEmoji,
      readySources,
      analysis,
      acceptedFindings,
      planFindings,
      thread,
      challengeTarget,
      setChallengeTarget,
      plan,
      story,
      busy,
      errors,
      clearError,
      liveMessage,
      announce,
      addFiles,
      retryFile,
      removeFile,
      toggleFilePrivate,
      loadSampleDataset,
      analyzeYear,
      setFindingStatus,
      sendAsk,
      generatePlan,
      generateStory,
      resetAll,
    }),
    [
      acceptedFindings,
      addFiles,
      analysis,
      analyzeYear,
      announce,
      busy,
      challengeTarget,
      clearError,
      errors,
      generatePlan,
      generateStory,
      initialQuestion,
      items,
      liveMessage,
      loadSampleDataset,
      mode,
      pastedContext,
      plan,
      planFindings,
      privacyShield,
      readySources,
      removeFile,
      resetAll,
      retryFile,
      sendAsk,
      setFindingStatus,
      setInitialQuestion,
      setPastedContext,
      story,
      storyIncludeEmoji,
      thread,
      toggleFilePrivate,
      totalBytes,
    ],
  );

  return <ReviewContext.Provider value={value}>{children}</ReviewContext.Provider>;
}

export function useReview(): ReviewContextValue {
  const ctx = useContext(ReviewContext);
  if (!ctx) throw new Error("useReview must be used within ReviewProvider");
  return ctx;
}
