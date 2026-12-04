import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { analysisInputSchema, COUNTRIES, SECTORS, type AnalysisInput } from "@/lib/analysis-schema";
import { runAnalysis } from "@/lib/analysis.functions";
import { demoMeta } from "@/lib/demo-data";
import { appHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/analyzer")({
  head: () => appHead("Compliance Analyzer", "Analyse a product feature against regulations in several countries."),
  component: Analyzer,
});

const empty: AnalysisInput = {
  productName: "",
  productDescription: "",
  proposedFeature: "",
  sector: "",
  countries: [],
  jurisdictions: "",
  dataProcessing: "",
};

function Analyzer() {
  const [form, setForm] = useState<AnalysisInput>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const analyse = useServerFn(runAnalysis);

  const mutation = useMutation({
    mutationFn: (data: AnalysisInput) => analyse({ data }),
    onSuccess: async (outcome) => {
      if (!outcome.ok) return void toast.error(outcome.error);
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["analyses"] }), queryClient.invalidateQueries({ queryKey: ["conflicts"] })]);
      toast.success("Analysis complete");
      void navigate({ to: "/results/$id", params: { id: outcome.id } });
    },
    onError: () => toast.error("The analysis could not be completed. Please try again."),
  });

  const set = <K extends keyof AnalysisInput>(key: K, value: AnalysisInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const toggleCountry = (c: string) => set("countries", form.countries.includes(c) ? form.countries.filter((x) => x !== c) : [...form.countries, c]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = analysisInputSchema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      toast.error("Please complete the highlighted fields.");
      return;
    }
    setErrors({});
    mutation.mutate(parsed.data);
  }

  const err = (key: string) => (errors[key] ? <p className="text-xs text-risk-high">{errors[key]}</p> : null);

  return (
    <div>
      <PageHeader title="Compliance Analyzer" description="Describe the feature and where it will run. The AI may only cite entries from your Regulatory Database.">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setForm({
              productName: demoMeta.productName,
              productDescription: demoMeta.productDescription,
              proposedFeature: demoMeta.proposedFeature,
              sector: demoMeta.sector,
              countries: [...demoMeta.countries],
              jurisdictions: "",
              dataProcessing: demoMeta.dataProcessing,
            });
            setErrors({});
          }}
        >
          Fill with demo scenario
        </Button>
      </PageHeader>

      <form onSubmit={submit} className="glass space-y-5 p-5 sm:p-6">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="productName">Product Name</Label>
            <Input id="productName" value={form.productName} onChange={(e) => set("productName", e.target.value)} maxLength={120} />
            {err("productName")}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sector">Business Sector</Label>
            <Select value={form.sector} onValueChange={(v) => set("sector", v)}>
              <SelectTrigger id="sector">
                <SelectValue placeholder="Choose a sector" />
              </SelectTrigger>
              <SelectContent>
                {SECTORS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {err("sector")}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="productDescription">Product Description</Label>
          <Textarea id="productDescription" rows={3} value={form.productDescription} onChange={(e) => set("productDescription", e.target.value)} maxLength={2000} />
          {err("productDescription")}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="proposedFeature">Proposed Feature</Label>
          <Textarea id="proposedFeature" rows={3} value={form.proposedFeature} onChange={(e) => set("proposedFeature", e.target.value)} maxLength={2000} />
          {err("proposedFeature")}
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Countries</legend>
          <div className="flex flex-wrap gap-2">
            {COUNTRIES.map((c) => {
              const on = form.countries.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleCountry(c)}
                  className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${on ? "border-primary bg-primary/25 text-foreground" : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"}`}
                >
                  {c}
                </button>
              );
            })}
          </div>
          {err("countries")}
        </fieldset>

        <div className="space-y-1.5">
          <Label htmlFor="jurisdictions">Jurisdictions</Label>
          <Input id="jurisdictions" placeholder="Optional: states, provinces or regimes, e.g. California, Bavaria" value={form.jurisdictions} onChange={(e) => set("jurisdictions", e.target.value)} maxLength={500} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="dataProcessing">Data Processing Details</Label>
          <Textarea id="dataProcessing" rows={4} placeholder="What data, whose data, where it is stored, who can access it, where it moves" value={form.dataProcessing} onChange={(e) => set("dataProcessing", e.target.value)} maxLength={3000} />
          {err("dataProcessing")}
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Results are decision support, not legal advice.</p>
          <Button type="submit" variant="brand" size="lg" disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {mutation.isPending ? "Analysing…" : "Analyze Compliance"}
          </Button>
        </div>

        {mutation.isPending ? (
          <div role="status" className="rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm">
            <p className="font-medium">Working on your analysis</p>
            <p className="mt-1 text-muted-foreground">
              Retrieving regulations for the selected countries, comparing their requirements and drafting solutions. This can take a minute or two; keep this page open.
            </p>
          </div>
        ) : null}
      </form>
    </div>
  );
}
