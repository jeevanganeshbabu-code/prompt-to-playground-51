import type { RiskLevel, SourceRef } from "./analysis-core";

export interface ConflictLike {
  status: string;
  risk_level: RiskLevel;
  sources: SourceRef[];
}

export function dashboardStats(analysisCount: number, conflicts: ConflictLike[]) {
  const open = conflicts.filter((c) => c.status !== "resolved");
  const highRiskRegs = new Set<string>();
  for (const c of open) {
    if (c.risk_level !== "high") continue;
    for (const s of c.sources) highRiskRegs.add(`${s.name}|${s.section}`);
  }
  const byRisk: Record<RiskLevel, number> = { high: 0, medium: 0, low: 0 };
  const byCountry = new Map<string, Record<RiskLevel, number>>();
  for (const c of open) {
    byRisk[c.risk_level] += 1;
    for (const country of new Set(c.sources.map((s) => s.country))) {
      const row = byCountry.get(country) ?? { high: 0, medium: 0, low: 0 };
      row[c.risk_level] += 1;
      byCountry.set(country, row);
    }
  }
  return {
    totalAnalyses: analysisCount,
    activeConflicts: open.length,
    highRiskRegulations: highRiskRegs.size,
    resolvedConflicts: conflicts.length - open.length,
    byRisk,
    byCountry: [...byCountry.entries()].map(([country, counts]) => ({ country, ...counts })),
  };
}
