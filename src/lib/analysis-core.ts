// Pure rules shared by the server and the UI: no imports that need a browser or a server.

export type RiskLevel = "high" | "medium" | "low";
export type SourceFlag = "verified" | "unverified" | "outdated";

export const SOLUTION_CATEGORIES = [
  "Regional data storage",
  "Data segregation",
  "Privacy-preserving architecture",
  "Access control",
  "Regional deployment",
  "Audit logging",
  "Other",
] as const;
export type SolutionCategory = (typeof SOLUTION_CATEGORIES)[number];

export interface SourceRef {
  id: string;
  regulationId: string | null;
  name: string;
  country: string;
  authority: string;
  section: string;
  text: string;
  textType: "summary" | "verbatim";
  url: string;
  effectiveDate: string | null;
  status: SourceFlag;
  isDemo: boolean;
}

export interface AnalysisConflict {
  code: string;
  title: string;
  description: string;
  riskLevel: RiskLevel;
  sourceIds: string[];
  resolution: string;
}

export interface AnalysisSolution {
  title: string;
  category: SolutionCategory;
  description: string;
  obligationsAddressed: string;
  conflictCodes: string[];
  residualRisk: string;
}

export interface AnalysisResult {
  executiveSummary: string;
  overallRisk: RiskLevel;
  sources: SourceRef[];
  applicable: { sourceId: string; relevance: string }[];
  jurisdictions: { country: string; position: string; riskLevel: RiskLevel; sourceIds: string[] }[];
  conflicts: AnalysisConflict[];
  solutions: AnalysisSolution[];
  uncertainties: string[];
  uncoveredCountries: string[];
  isDemo: boolean;
  generatedAt: string;
}

export interface RawSolution {
  title: string;
  category: string;
  description: string;
  obligationsAddressed: string;
  conflictRefs: string[];
  residualRisk: string;
}

export interface RawAnalysis {
  executiveSummary: string;
  applicable: { sourceId: string; relevance: string }[];
  jurisdictions: { country: string; position: string; riskLevel: string; sourceIds: string[] }[];
  conflicts: {
    ref: string;
    title: string;
    description: string;
    riskLevel: string;
    sourceIds: string[];
    resolution: string;
  }[];
  solutions: RawSolution[];
  uncertainties: string[];
}

const RISK_ORDER: Record<RiskLevel, number> = { low: 0, medium: 1, high: 2 };

export function asRisk(value: unknown): RiskLevel {
  return value === "high" || value === "medium" || value === "low" ? value : "medium";
}

export function maxRisk(levels: RiskLevel[]): RiskLevel {
  let top: RiskLevel = "low";
  for (const level of levels) if (RISK_ORDER[level] > RISK_ORDER[top]) top = level;
  return top;
}

export const STALE_AFTER_DAYS = 365;

/** A source only counts as verified with a check date in the last 12 months. */
export function sourceFlag(
  reg: { verification_status: string; last_verified_at: string | null },
  now: Date = new Date(),
): SourceFlag {
  if (reg.verification_status === "outdated") return "outdated";
  if (reg.verification_status !== "verified" || !reg.last_verified_at) return "unverified";
  const ageDays = (now.getTime() - new Date(reg.last_verified_at).getTime()) / 86_400_000;
  return ageDays > STALE_AFTER_DAYS ? "outdated" : "verified";
}

export interface RegulationLike {
  id: string;
  name: string;
  country: string;
  authority: string;
  section: string;
  legal_text: string;
  text_type: string;
  source_url: string;
  effective_date: string | null;
  verification_status: string;
  last_verified_at: string | null;
  is_demo: boolean;
}

export function toSources(regs: RegulationLike[], now: Date = new Date()): SourceRef[] {
  return regs.map((r, i) => ({
    id: `S${i + 1}`,
    regulationId: r.id,
    name: r.name,
    country: r.country,
    authority: r.authority,
    section: r.section,
    text: r.legal_text,
    textType: r.text_type === "verbatim" ? "verbatim" : "summary",
    url: r.source_url,
    effectiveDate: r.effective_date,
    status: sourceFlag(r, now),
    isDemo: r.is_demo,
  }));
}

function asCategory(value: string): SolutionCategory {
  return (SOLUTION_CATEGORIES as readonly string[]).includes(value)
    ? (value as SolutionCategory)
    : "Other";
}

export function sanitizeSolutions(
  raw: RawSolution[],
  refToCode: Map<string, string>,
): AnalysisSolution[] {
  return raw.map((s) => ({
    title: s.title,
    category: asCategory(s.category),
    description: s.description,
    obligationsAddressed: s.obligationsAddressed,
    conflictCodes: [...new Set(s.conflictRefs.map((r) => refToCode.get(r)).filter((c) => c !== undefined))],
    residualRisk: s.residualRisk,
  }));
}

/**
 * Keeps only what the retrieved sources support: citations to anything outside
 * the supplied list are dropped, and a conflict left with no citation is moved
 * to the uncertainties instead of being reported as a conflict.
 */
export function sanitizeAnalysis(
  raw: RawAnalysis,
  sources: SourceRef[],
  countries: string[],
  now: Date = new Date(),
): AnalysisResult {
  const valid = new Set(sources.map((s) => s.id));
  const keep = (ids: string[]) => [...new Set(ids.filter((id) => valid.has(id)))];
  const uncertainties = [...raw.uncertainties];

  const seen = new Set<string>();
  const applicable = raw.applicable.filter((a) => {
    if (!valid.has(a.sourceId) || seen.has(a.sourceId)) return false;
    seen.add(a.sourceId);
    return true;
  });

  const conflicts: AnalysisConflict[] = [];
  const refToCode = new Map<string, string>();
  for (const c of raw.conflicts) {
    const sourceIds = keep(c.sourceIds);
    if (sourceIds.length === 0) {
      uncertainties.push(
        `Possible issue with no supporting source in the library, so it is not listed as a conflict: ${c.title}`,
      );
      continue;
    }
    const code = `CF-${String(conflicts.length + 1).padStart(3, "0")}`;
    refToCode.set(c.ref, code);
    conflicts.push({
      code,
      title: c.title,
      description: c.description,
      riskLevel: asRisk(c.riskLevel),
      sourceIds,
      resolution: c.resolution,
    });
  }

  const covered = new Set(sources.map((s) => s.country));
  const uncoveredCountries = countries.filter((c) => !covered.has(c));
  const flagged = sources.filter((s) => s.status !== "verified").length;
  if (flagged > 0) {
    uncertainties.push(
      `${flagged} of ${sources.length} cited library entries are unverified or outdated. Check them against the official source before relying on this analysis.`,
    );
  }

  return {
    executiveSummary: raw.executiveSummary,
    overallRisk: maxRisk(conflicts.map((c) => c.riskLevel)),
    sources,
    applicable,
    jurisdictions: raw.jurisdictions.map((j) => ({
      country: j.country,
      position: j.position,
      riskLevel: asRisk(j.riskLevel),
      sourceIds: keep(j.sourceIds),
    })),
    conflicts,
    solutions: sanitizeSolutions(raw.solutions, refToCode),
    uncertainties,
    uncoveredCountries,
    isDemo: false,
    generatedAt: now.toISOString(),
  };
}
