import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { ReportMeta } from "./report-pdf";
import { asRisk, type AnalysisResult, type RiskLevel, type SourceRef } from "./analysis-core";

export type Analysis = Omit<Tables<"analyses">, "result" | "overall_risk"> & {
  result: AnalysisResult;
  overall_risk: RiskLevel;
};
export type Conflict = Omit<Tables<"conflicts">, "sources" | "risk_level"> & {
  sources: SourceRef[];
  risk_level: RiskLevel;
};
export type Regulation = Tables<"regulations">;

const toAnalysis = (row: Tables<"analyses">): Analysis => ({
  ...row,
  overall_risk: asRisk(row.overall_risk),
  result: row.result as unknown as AnalysisResult,
});

export const analysesQuery = queryOptions({
  queryKey: ["analyses"],
  queryFn: async () => {
    const { data, error } = await supabase.from("analyses").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data.map(toAnalysis);
  },
});

export const analysisQuery = (id: string) =>
  queryOptions({
    queryKey: ["analyses", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("analyses").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!data) throw notFound();
      return toAnalysis(data);
    },
  });

export const conflictsQuery = queryOptions({
  queryKey: ["conflicts"],
  queryFn: async () => {
    const { data, error } = await supabase.from("conflicts").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data.map(
      (row): Conflict => ({
        ...row,
        risk_level: asRisk(row.risk_level),
        sources: (row.sources as unknown as SourceRef[]) ?? [],
      }),
    );
  },
});

export const regulationsQuery = queryOptions({
  queryKey: ["regulations"],
  queryFn: async () => {
    const { data, error } = await supabase.from("regulations").select("*").order("country").order("name");
    if (error) throw error;
    return data;
  },
});

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: async () => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) throw new Error("Not signed in");
    const { data, error } = await supabase.from("profiles").select("*").eq("id", auth.user.id).maybeSingle();
    if (error) throw error;
    return {
      id: auth.user.id,
      email: auth.user.email ?? "",
      full_name: data?.full_name ?? "",
      company: data?.company ?? "",
      job_title: data?.job_title ?? "",
    };
  },
});

export const toMeta = (a: Analysis): ReportMeta => ({
  productName: a.product_name,
  productDescription: a.product_description,
  proposedFeature: a.proposed_feature,
  sector: a.sector,
  countries: a.countries,
  jurisdictions: a.jurisdictions,
  dataProcessing: a.data_processing,
  createdAt: a.created_at,
});
