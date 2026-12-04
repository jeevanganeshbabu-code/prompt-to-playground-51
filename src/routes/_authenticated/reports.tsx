import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { DownloadReportButton } from "@/components/analysis-view";
import { DemoBadge, RiskBadge } from "@/components/badges";
import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { demoMeta, demoResult } from "@/lib/demo-data";
import { appHead } from "@/lib/head";
import { analysesQuery, toMeta } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => appHead("Reports", "Download a PDF compliance report for any analysis."),
  loader: ({ context }) => context.queryClient.ensureQueryData(analysesQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Reports,
});

function Reports() {
  const { data: analyses } = useSuspenseQuery(analysesQuery);
  return (
    <div>
      <PageHeader
        title="Reports"
        description="Each PDF contains the executive summary, product details, jurisdictions, applicable regulations, conflicts, risk assessment, technical recommendations and source references."
      />
      <div className="space-y-3">
        {analyses.map((a) => (
          <div key={a.id} className="glass grid gap-3 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <RiskBadge level={a.overall_risk} />
                <span className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
              </div>
              <Link to="/results/$id" params={{ id: a.id }} className="mt-2 block truncate font-semibold hover:text-electric">
                {a.product_name}
              </Link>
              <p className="truncate text-sm text-muted-foreground">{a.countries.join(" · ")}</p>
            </div>
            <DownloadReportButton meta={toMeta(a)} result={a.result} />
          </div>
        ))}

        <div className="glass grid gap-3 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="min-w-0">
            <DemoBadge />
            <p className="mt-2 truncate font-semibold">{demoMeta.productName}</p>
            <p className="text-sm text-muted-foreground">Sample report for the simulated cloud-company scenario.</p>
          </div>
          <DownloadReportButton meta={demoMeta} result={demoResult} variant="outline" />
        </div>
      </div>
      {analyses.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          You have no analyses yet.{" "}
          <Button asChild variant="link" className="h-auto p-0">
            <Link to="/analyzer">Run one</Link>
          </Button>{" "}
          to get your own report.
        </p>
      ) : null}
    </div>
  );
}
