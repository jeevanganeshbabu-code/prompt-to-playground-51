import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SOLUTION_CATEGORIES, type SolutionCategory } from "@/lib/analysis-core";
import { regenerateSolutions } from "@/lib/analysis.functions";
import { appHead } from "@/lib/head";
import { analysesQuery } from "@/lib/queries";

const CHOICES = SOLUTION_CATEGORIES.filter((c) => c !== "Other");

export const Route = createFileRoute("/_authenticated/solutions")({
  head: () => appHead("AI Solution Generator", "Technical solutions for the conflicts in an analysis, with the obligations they address and the risk that remains."),
  validateSearch: (s: Record<string, unknown>) => ({ analysis: typeof s["analysis"] === "string" ? s["analysis"] : "" }),
  loader: ({ context }) => context.queryClient.ensureQueryData(analysesQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Solutions,
});

function Solutions() {
  const { data: analyses } = useSuspenseQuery(analysesQuery);
  const { analysis: selectedId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const [categories, setCategories] = useState<SolutionCategory[]>([...CHOICES]);
  const generate = useServerFn(regenerateSolutions);
  const current = analyses.find((a) => a.id === selectedId) ?? analyses[0];

  const mutation = useMutation({
    mutationFn: (analysisId: string) => generate({ data: { analysisId, categories } }),
    onSuccess: async (outcome) => {
      if (!outcome.ok) return void toast.error(outcome.error);
      await queryClient.invalidateQueries({ queryKey: ["analyses"] });
      toast.success("Solutions updated");
    },
    onError: () => toast.error("The solutions could not be generated. Please try again."),
  });

  if (!current) {
    return (
      <div>
        <PageHeader title="AI Solution Generator" description="Technical ways to resolve the conflicts in an analysis." />
        <EmptyState title="Run an analysis first" text="Solutions are generated for the conflicts found in an analysis.">
          <Button asChild variant="brand">
            <Link to="/analyzer">Run an analysis</Link>
          </Button>
        </EmptyState>
      </div>
    );
  }

  const { result } = current;
  return (
    <div>
      <PageHeader title="AI Solution Generator" description="Pick an analysis and the kinds of solution you want. Each one states which cited obligations it addresses and what risk remains." />

      <div className="glass space-y-5 p-5">
        <div className="space-y-1.5">
          <label htmlFor="analysis-select" className="text-sm font-medium">
            Analysis
          </label>
          <Select value={current.id} onValueChange={(v) => void navigate({ to: ".", search: { analysis: v } })}>
            <SelectTrigger id="analysis-select" className="max-w-md">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {analyses.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.product_name} · {new Date(a.created_at).toLocaleDateString("en-GB")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <fieldset>
          <legend className="text-sm font-medium">Solution types</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {CHOICES.map((c) => (
              <label key={c} className="flex items-center gap-2.5 rounded-lg bg-secondary/40 px-3 py-2 text-sm">
                <Checkbox
                  checked={categories.includes(c)}
                  onCheckedChange={(on) => setCategories((prev) => (on === true ? [...prev, c] : prev.filter((x) => x !== c)))}
                />
                {c}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            {result.conflicts.length} conflicts in this analysis. Generating replaces its current solutions.
          </p>
          <Button variant="brand" disabled={mutation.isPending || categories.length === 0 || result.conflicts.length === 0} onClick={() => mutation.mutate(current.id)}>
            {mutation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {mutation.isPending ? "Generating…" : "Generate solutions"}
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {result.solutions.map((s, i) => (
          <article key={`${s.title}-${i}`} className="glass p-5">
            <span className="text-xs font-medium text-electric">{s.category}</span>
            <h2 className="mt-1 font-semibold">{s.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{s.description}</p>
            <p className="mt-3 text-sm">
              <span className="font-medium">Obligations addressed: </span>
              <span className="text-muted-foreground">{s.obligationsAddressed}</span>
            </p>
            <p className="mt-2 text-sm">
              <span className="font-medium text-risk-medium">Remaining risk: </span>
              <span className="text-muted-foreground">{s.residualRisk}</span>
            </p>
            {s.conflictCodes.length > 0 ? <p className="mt-3 font-mono text-xs text-muted-foreground">Addresses {s.conflictCodes.join(", ")}</p> : null}
          </article>
        ))}
      </div>
      {result.solutions.length === 0 ? <EmptyState title="No solutions yet" text="Choose the solution types above and generate them." /> : null}
      <p className="mt-4 text-xs text-muted-foreground">
        Source IDs such as S1 refer to the entries listed in{" "}
        <Link to="/results/$id" params={{ id: current.id }} className="text-electric hover:underline">
          this analysis
        </Link>
        .
      </p>
    </div>
  );
}
