import React from "react";
import { Card } from "@/components/ui/Card";
import type { Kpi } from "@/types/findings";

export function KpiStrip({ kpis }: { kpis: Kpi[] }) {
  if (kpis.length === 0) return null;
  return (
    <section aria-label="Key metrics" className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
      {kpis.map((kpi, idx) => (
        <Card key={`${kpi.label}-${idx}`} variant="flat" className="p-4">
          <p className="text-mono font-medium uppercase tracking-wide text-fg-muted">
            {kpi.label}
          </p>
          <p className="mt-1.5 font-mono text-h2 font-bold text-fg tabular-nums">
            {kpi.value}
          </p>
          <p className="mt-1 text-mono text-fg-muted">{kpi.detail}</p>
        </Card>
      ))}
    </section>
  );
}
