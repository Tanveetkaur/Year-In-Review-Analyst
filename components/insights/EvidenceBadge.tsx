"use client";

import React from "react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { useT } from "@/lib/i18n/useT";
import type { EvidenceStrength } from "@/types/findings";

const VARIANT_MAP: Record<EvidenceStrength, BadgeVariant> = {
  strong: "emerald",
  moderate: "indigo",
  thin: "amber",
};

export function EvidenceBadge({ strength }: { strength: EvidenceStrength }) {
  const { t } = useT();
  return <Badge variant={VARIANT_MAP[strength]}>{t(`evidence.${strength}`)}</Badge>;
}
