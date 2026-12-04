import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, ExternalLink, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { RiskBadge, StatusBadge } from "@/components/badges";
import { EmptyState, PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { appHead } from "@/lib/head";
import { conflictsQuery } from "@/lib/queries";

const pick = (v: unknown, allowed: readonly string[]) => (typeof v === "string" && allowed.includes(v) ? v : "all");

export const Route = createFileRoute("/_authenticated/conflicts")({
  head: () => appHead("Conflict Resolver", "Every identified conflict with its sources, risk level and suggested resolution."),
  validateSearch: (s: Record<string, unknown>) => ({
    risk: pick(s["risk"], ["high", "medium", "low"]),
    status: pick(s["status"], ["open", "resolved"]),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(conflictsQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Conflicts,
});

function Conflicts() {
  const { data: conflicts } = useSuspenseQuery(conflictsQuery);
  const { risk, status } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();

  const setStatus = useMutation({
    mutationFn: async ({ id, resolved }: { id: string; resolved: boolean }) => {
      const { error } = await supabase
        .from("conflicts")
        .update({ status: resolved ? "resolved" : "open", resolved_at: resolved ? new Date().toISOString() : null })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: async (_d, v) => {
      await queryClient.invalidateQueries({ queryKey: ["conflicts"] });
      toast.success(v.resolved ? "Marked as resolved" : "Reopened");
    },
    onError: () => toast.error("The conflict could not be updated"),
  });

  const shown = conflicts.filter((c) => (risk === "all" || c.risk_level === risk) && (status === "all" || c.status === status));

  return (
    <div>
      <PageHeader title="Conflict Resolver" description="Conflicts found by your analyses. Descriptions and resolutions are AI interpretation; the cited provisions come from your library.">
        <Select value={risk} onValueChange={(v) => void navigate({ to: ".", search: (prev) => ({ ...prev, risk: v }) })}>
          <SelectTrigger className="w-36" aria-label="Filter by risk">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All risks</SelectItem>
            <SelectItem value="high">High risk</SelectItem>
            <SelectItem value="medium">Medium risk</SelectItem>
            <SelectItem value="low">Low risk</SelectItem>
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(v) => void navigate({ to: ".", search: (prev) => ({ ...prev, status: v }) })}>
          <SelectTrigger className="w-36" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="resolved">Resolved</SelectItem>
          </SelectContent>
        </Select>
      </PageHeader>

      {conflicts.length === 0 ? (
        <EmptyState title="No conflicts yet" text="Conflicts appear here after you run an analysis.">
          <Button asChild variant="brand">
            <Link to="/analyzer">Run an analysis</Link>
          </Button>
        </EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState title="No conflicts match" text="Change the filters to see more." />
      ) : (
        <div className="space-y-4">
          {shown.map((c) => {
            const resolved = c.status === "resolved";
            return (
              <article key={c.id} className={`glass p-5 ${resolved ? "opacity-70" : ""}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">{c.conflict_code}</span>
                  <RiskBadge level={c.risk_level} />
                  {resolved ? (
                    <span className="inline-flex items-center gap-1 text-xs text-risk-low">
                      <CheckCircle2 className="size-3.5" /> Resolved
                    </span>
                  ) : null}
                </div>
                <h2 className="mt-2 text-lg font-semibold">{c.title}</h2>

                <div className="mt-3 space-y-2">
                  {c.sources.map((s) => (
                    <div key={s.id} className="rounded-lg bg-secondary/50 p-3 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{s.name}</span>
                        <StatusBadge status={s.status} />
                      </div>
                      <dl className="mt-2 grid gap-x-6 gap-y-1 text-xs text-muted-foreground sm:grid-cols-3">
                        <div>
                          <dt className="inline">Country: </dt>
                          <dd className="inline text-foreground">{s.country}</dd>
                        </div>
                        <div>
                          <dt className="inline">Legal section: </dt>
                          <dd className="inline text-foreground">{s.section}</dd>
                        </div>
                        <div>
                          <dt className="inline">Official source: </dt>
                          <dd className="inline">
                            {s.url ? (
                              <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-electric hover:underline">
                                Open <ExternalLink className="size-3" />
                              </a>
                            ) : (
                              "not recorded"
                            )}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  ))}
                </div>

                <p className="mt-3 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Conflict (AI interpretation): </span>
                  {c.description}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  <span className="font-medium text-electric">Suggested resolution: </span>
                  {c.suggested_resolution}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant={resolved ? "outline" : "brand"}
                    disabled={setStatus.isPending}
                    onClick={() => setStatus.mutate({ id: c.id, resolved: !resolved })}
                  >
                    {resolved ? <RotateCcw /> : <CheckCircle2 />}
                    {resolved ? "Reopen" : "Mark as resolved"}
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link to="/results/$id" params={{ id: c.analysis_id }}>
                      View analysis
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
