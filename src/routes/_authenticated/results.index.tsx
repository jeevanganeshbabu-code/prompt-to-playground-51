import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { RiskBadge } from "@/components/badges";
import { EmptyState, PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { appHead } from "@/lib/head";
import { analysesQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/results/")({
  head: () => appHead("Analysis Results", "Every compliance analysis you have run."),
  loader: ({ context }) => context.queryClient.ensureQueryData(analysesQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Results,
});

function Results() {
  const { data: analyses } = useSuspenseQuery(analysesQuery);
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("analyses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["analyses"] }), queryClient.invalidateQueries({ queryKey: ["conflicts"] })]);
      toast.success("Analysis deleted");
    },
    onError: () => toast.error("The analysis could not be deleted"),
  });

  return (
    <div>
      <PageHeader title="Analysis Results" description="Open an analysis to see its conflicts, comparison, solutions and sources.">
        <Button asChild variant="brand">
          <Link to="/analyzer">New analysis</Link>
        </Button>
      </PageHeader>
      {analyses.length === 0 ? (
        <EmptyState title="Nothing here yet" text="Your analyses appear here once you run one.">
          <Button asChild variant="brand">
            <Link to="/analyzer">Run an analysis</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {analyses.map((a) => (
            <div key={a.id} className="glass grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-5">
              <Link to="/results/$id" params={{ id: a.id }} className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <RiskBadge level={a.overall_risk} />
                  <span className="text-xs text-muted-foreground">
                    {new Date(a.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · {a.result.conflicts.length} conflicts
                  </span>
                </div>
                <h2 className="mt-2 truncate font-semibold hover:text-electric">{a.product_name}</h2>
                <p className="truncate text-sm text-muted-foreground">{a.countries.join(" · ")}</p>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${a.product_name}`}
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm(`Delete the analysis for "${a.product_name}" and its conflicts?`)) remove.mutate(a.id);
                }}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
