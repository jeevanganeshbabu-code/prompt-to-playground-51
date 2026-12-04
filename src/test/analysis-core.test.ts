import { describe, expect, it } from "vitest";
import { sanitizeAnalysis, sourceFlag, type RawAnalysis, type SourceRef } from "@/lib/analysis-core";
import { dashboardStats } from "@/lib/dashboard-stats";

const source = (id: string, country: string, status: SourceRef["status"] = "verified"): SourceRef => ({
  id,
  regulationId: null,
  name: `Law ${id}`,
  country,
  authority: "",
  section: "s.1",
  text: "",
  textType: "summary",
  url: "",
  effectiveDate: null,
  status,
  isDemo: false,
});

const raw: RawAnalysis = {
  executiveSummary: "x",
  applicable: [
    { sourceId: "S1", relevance: "a" },
    { sourceId: "S99", relevance: "invented" },
  ],
  jurisdictions: [{ country: "A", position: "p", riskLevel: "high", sourceIds: ["S1", "S42"] }],
  conflicts: [
    { ref: "c1", title: "Invented", description: "", riskLevel: "high", sourceIds: ["S77"], resolution: "" },
    { ref: "c2", title: "Real", description: "", riskLevel: "medium", sourceIds: ["S1", "S2", "S77"], resolution: "" },
  ],
  solutions: [
    { title: "t", category: "Audit logging", description: "", obligationsAddressed: "", conflictRefs: ["c1", "c2"], residualRisk: "" },
  ],
  uncertainties: [],
};

describe("citations", () => {
  const result = sanitizeAnalysis(raw, [source("S1", "A"), source("S2", "B")], ["A", "B", "C"]);

  it("never keeps a citation that was not in the retrieved sources", () => {
    expect(result.applicable.map((a) => a.sourceId)).toEqual(["S1"]);
    expect(result.jurisdictions[0]?.sourceIds).toEqual(["S1"]);
    expect(result.conflicts[0]?.sourceIds).toEqual(["S1", "S2"]);
  });

  it("does not report a conflict that has no supporting source", () => {
    expect(result.conflicts.map((c) => c.title)).toEqual(["Real"]);
    expect(result.conflicts[0]?.code).toBe("CF-001");
    expect(result.uncertainties.some((u) => u.includes("Invented"))).toBe(true);
    expect(result.solutions[0]?.conflictCodes).toEqual(["CF-001"]);
    expect(result.overallRisk).toBe("medium");
  });

  it("names the countries the library does not cover", () => {
    expect(result.uncoveredCountries).toEqual(["C"]);
  });

  it("explains uncertainty when cited sources are unverified", () => {
    const r = sanitizeAnalysis(raw, [source("S1", "A", "unverified"), source("S2", "B")], ["A", "B"]);
    expect(r.uncertainties.some((u) => u.startsWith("1 of 2"))).toBe(true);
  });
});

describe("source verification status", () => {
  const now = new Date("2026-12-04T00:00:00Z");
  it("flags a source verified more than 12 months ago as outdated", () => {
    expect(sourceFlag({ verification_status: "verified", last_verified_at: "2025-11-01T00:00:00Z" }, now)).toBe("outdated");
    expect(sourceFlag({ verification_status: "verified", last_verified_at: "2026-06-01T00:00:00Z" }, now)).toBe("verified");
  });
  it("treats a source with no check date as unverified", () => {
    expect(sourceFlag({ verification_status: "verified", last_verified_at: null }, now)).toBe("unverified");
  });
});

describe("dashboard numbers", () => {
  it("counts open, resolved and high-risk regulations", () => {
    const stats = dashboardStats(3, [
      { status: "open", risk_level: "high", sources: [source("S1", "A"), source("S2", "B")] },
      { status: "open", risk_level: "low", sources: [source("S1", "A")] },
      { status: "resolved", risk_level: "high", sources: [source("S3", "C")] },
    ]);
    expect(stats.totalAnalyses).toBe(3);
    expect(stats.activeConflicts).toBe(2);
    expect(stats.resolvedConflicts).toBe(1);
    expect(stats.highRiskRegulations).toBe(2);
    expect(stats.byRisk).toEqual({ high: 1, medium: 0, low: 1 });
    expect(stats.byCountry.find((c) => c.country === "A")).toEqual({ country: "A", high: 1, medium: 0, low: 1 });
  });
});
