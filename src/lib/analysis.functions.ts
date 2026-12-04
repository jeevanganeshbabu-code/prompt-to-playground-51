import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";
import { sanitizeAnalysis, sanitizeSolutions, toSources, type AnalysisResult } from "./analysis-core";
import { analysisInputSchema, solutionsInputSchema } from "./analysis-schema";
import { aiErrorMessage, generateAnalysis, generateSolutions } from "./analysis.server";

const json = (value: unknown) => value as Exclude<Json, null>;

type Outcome = { ok: true; id: string } | { ok: false; error: string };

export const runAnalysis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => analysisInputSchema.parse(d))
  .handler(async ({ data, context }): Promise<Outcome> => {
    const { supabase, userId } = context;
    const { data: regs, error: regError } = await supabase
      .from("regulations")
      .select("*")
      .in("country", data.countries)
      .order("country")
      .limit(80);
    if (regError) {
      console.error(regError);
      return { ok: false, error: "The regulation library could not be read. Please try again." };
    }
    const sources = toSources(regs);
    if (sources.length === 0) {
      return {
        ok: false,
        error:
          "Your regulation library has no entries for the selected countries, so there is nothing to cite. Add regulations for them first.",
      };
    }

    let result: AnalysisResult;
    try {
      result = sanitizeAnalysis(await generateAnalysis(data, sources), sources, data.countries);
    } catch (error) {
      return { ok: false, error: aiErrorMessage(error) };
    }

    const { data: saved, error: saveError } = await supabase
      .from("analyses")
      .insert({
        user_id: userId,
        product_name: data.productName,
        product_description: data.productDescription,
        proposed_feature: data.proposedFeature,
        sector: data.sector,
        countries: data.countries,
        jurisdictions: data.jurisdictions,
        data_processing: data.dataProcessing,
        overall_risk: result.overallRisk,
        result: json(result),
      })
      .select("id")
      .single();
    if (saveError || !saved) {
      console.error(saveError);
      return { ok: false, error: "The analysis finished but could not be saved. Please try again." };
    }

    if (result.conflicts.length > 0) {
      const byId = new Map(sources.map((s) => [s.id, s]));
      const rows = result.conflicts.map((c) => {
        const cited = c.sourceIds.map((id) => byId.get(id)).filter((s) => s !== undefined);
        return {
          analysis_id: saved.id,
          user_id: userId,
          conflict_code: c.code,
          title: c.title,
          regulation_name: [...new Set(cited.map((s) => s.name))].join(" vs "),
          country: [...new Set(cited.map((s) => s.country))].join(", "),
          legal_section: cited.map((s) => s.section).join("; "),
          sources: json(cited),
          description: c.description,
          risk_level: c.riskLevel,
          suggested_resolution: c.resolution,
        };
      });
      const { error: conflictError } = await supabase.from("conflicts").insert(rows);
      if (conflictError) console.error(conflictError);
    }
    return { ok: true, id: saved.id };
  });

export const regenerateSolutions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => solutionsInputSchema.parse(d))
  .handler(async ({ data, context }): Promise<Outcome> => {
    const { supabase } = context;
    const { data: row, error } = await supabase.from("analyses").select("*").eq("id", data.analysisId).maybeSingle();
    if (error || !row) return { ok: false, error: "That analysis could not be found." };
    const result = row.result as unknown as AnalysisResult;
    if (result.conflicts.length === 0) {
      return { ok: false, error: "This analysis has no conflicts, so there is nothing to solve." };
    }
    try {
      const raw = await generateSolutions(
        { name: row.product_name, feature: row.proposed_feature, dataProcessing: row.data_processing },
        result.conflicts,
        result.sources,
        data.categories,
      );
      const codes = new Map(result.conflicts.map((c) => [c.code, c.code]));
      result.solutions = sanitizeSolutions(raw, codes);
    } catch (e) {
      return { ok: false, error: aiErrorMessage(e) };
    }
    const { error: updateError } = await supabase
      .from("analyses")
      .update({ result: json(result) })
      .eq("id", row.id);
    if (updateError) return { ok: false, error: "The new solutions could not be saved. Please try again." };
    return { ok: true, id: row.id };
  });
