import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { SOLUTION_CATEGORIES, type AnalysisConflict, type RawAnalysis, type RawSolution, type SourceRef } from "./analysis-core";
import type { AnalysisInput } from "./analysis-schema";

const RULES = `You are LEXFORGE, an assistant that compares regulations across jurisdictions for a proposed product feature.

Rules you must follow without exception:
- SOURCES is the only legal material you may use. It was retrieved from the user's regulation library.
- Every legal statement must cite the sourceIds it rests on. Never name, cite or allude to a statute, article, section, case, guideline or regulator decision that is not in SOURCES, even if you know it exists.
- If SOURCES does not cover a country or a question, say so in "uncertainties". Do not fill the gap from memory.
- Text marked "summary" is a paraphrase, not statutory wording. Never present it as a quotation of the law.
- Name in "uncertainties" every point that depends on a source marked unverified or outdated, and every place where your reading could reasonably differ.
- "description", "position", "relevance" and "resolution" are your interpretation. Word them as interpretation ("appears to", "may", "is likely to"), not as settled law.
- A conflict exists where obligations in two or more sources pull in different directions for this feature, or where a source restricts something the feature needs. Cite every source involved. Report no conflict that you cannot tie to SOURCES.
- Solutions must be technically feasible engineering measures. For each, say which cited obligations it addresses and what risk remains afterwards. Never claim a solution removes all legal risk.
- This is decision support, not legal advice. Write plainly and concisely.`;

const str = { type: "string" } as const;
const strArr = { type: "array", items: str } as const;
const risk = { type: "string", enum: ["high", "medium", "low"] } as const;
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

const solutionSchema = obj({
  title: str,
  category: { type: "string", enum: [...SOLUTION_CATEGORIES] },
  description: str,
  obligationsAddressed: str,
  conflictRefs: strArr,
  residualRisk: str,
});

const analysisJsonSchema = obj({
  executiveSummary: str,
  applicable: { type: "array", items: obj({ sourceId: str, relevance: str }) },
  jurisdictions: {
    type: "array",
    items: obj({ country: str, position: str, riskLevel: risk, sourceIds: strArr }),
  },
  conflicts: {
    type: "array",
    items: obj({ ref: str, title: str, description: str, riskLevel: risk, sourceIds: strArr, resolution: str }),
  },
  solutions: { type: "array", items: solutionSchema },
  uncertainties: strArr,
});

const solutionsJsonSchema = obj({ solutions: { type: "array", items: solutionSchema } });

const rawSolution = z.object({
  title: z.string(),
  category: z.string(),
  description: z.string(),
  obligationsAddressed: z.string(),
  conflictRefs: z.array(z.string()),
  residualRisk: z.string(),
});
const rawAnalysis = z.object({
  executiveSummary: z.string(),
  applicable: z.array(z.object({ sourceId: z.string(), relevance: z.string() })),
  jurisdictions: z.array(
    z.object({ country: z.string(), position: z.string(), riskLevel: z.string(), sourceIds: z.array(z.string()) }),
  ),
  conflicts: z.array(
    z.object({
      ref: z.string(),
      title: z.string(),
      description: z.string(),
      riskLevel: z.string(),
      sourceIds: z.array(z.string()),
      resolution: z.string(),
    }),
  ),
  solutions: z.array(rawSolution),
  uncertainties: z.array(z.string()),
});

function sourcesBlock(sources: SourceRef[]) {
  return sources
    .map(
      (s) =>
        `[${s.id}] ${s.name} | ${s.country} | ${s.section} | authority: ${s.authority || "not recorded"} | effective: ${s.effectiveDate ?? "not recorded"} | status: ${s.status} | text (${s.textType}): ${s.text}`,
    )
    .join("\n");
}

async function askModel(input: string, name: string, schema: Record<string, unknown>): Promise<unknown> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions: RULES,
    input,
    text: { format: { type: "json_schema", name, schema, strict: true } },
  });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  if (!text.trim()) throw new Error("The model returned no analysis.");
  return JSON.parse(text);
}

export async function generateAnalysis(input: AnalysisInput, sources: SourceRef[]): Promise<RawAnalysis> {
  const prompt = `PRODUCT
Name: ${input.productName}
Description: ${input.productDescription}
Proposed feature: ${input.proposedFeature}
Business sector: ${input.sector}
Countries: ${input.countries.join(", ")}
Specific jurisdictions: ${input.jurisdictions || "none given"}
Data processing: ${input.dataProcessing}

SOURCES
${sourcesBlock(sources)}

Task: decide which sources apply to the feature, compare the position of each listed country (one "jurisdictions" entry per country; for a country with no source say that no source was retrieved and cite nothing), list the conflicts with a short unique "ref" each, and propose technical solutions that reference the conflict refs they address.`;
  return rawAnalysis.parse(await askModel(prompt, "compliance_analysis", analysisJsonSchema));
}

export async function generateSolutions(
  product: { name: string; feature: string; dataProcessing: string },
  conflicts: AnalysisConflict[],
  sources: SourceRef[],
  categories: string[],
): Promise<RawSolution[]> {
  const prompt = `PRODUCT
Name: ${product.name}
Proposed feature: ${product.feature}
Data processing: ${product.dataProcessing}

CONFLICTS
${conflicts.map((c) => `[${c.code}] ${c.title} (risk ${c.riskLevel}; sources ${c.sourceIds.join(", ")}): ${c.description}`).join("\n")}

SOURCES
${sourcesBlock(sources)}

Task: propose technical solutions in these categories only: ${categories.join(", ")}. Give at least one per category where it genuinely helps. In "conflictRefs" use the conflict codes above. In "obligationsAddressed" name the cited obligations by sourceId.`;
  const parsed = z.object({ solutions: z.array(rawSolution) }).parse(await askModel(prompt, "technical_solutions", solutionsJsonSchema));
  return parsed.solutions;
}

export function aiErrorMessage(error: unknown): string {
  if (error instanceof GatewayError) {
    console.error("AI gateway error", error.toJSON());
    if (error.code === "payment_required") return "The AI credits for this workspace have run out. Add credits and try again.";
    if (error.code === "rate_limited" || error.httpStatus === 429) return "The AI service is busy right now. Wait a minute and try again.";
    if (error.outcome === "unknown") return "The analysis was interrupted. Check your results list before running it again.";
    return "The AI service could not complete the analysis. Please try again.";
  }
  console.error("Analysis failed", error);
  return "The analysis came back in an unexpected shape. Please try again.";
}
