import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { AnalysisView, DownloadReportButton } from "@/components/analysis-view";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { appHead } from "@/lib/head";
import { analysisQuery, toMeta } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/results/$id")({
  head: () => appHead("Analysis", "Conflicts, jurisdiction comparison, solutions and sources for one analysis."),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(analysisQuery(params.id)),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ResultPage,
});

function ResultPage() {
  const { id } = Route.useParams();
  const { data: analysis } = useSuspenseQuery(analysisQuery(id));
  const meta = toMeta(analysis);
  return (
    <div>
      <Link to="/results" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All results
      </Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold sm:text-3xl">{analysis.product_name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{analysis.countries.join(" · ")}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link to="/solutions" search={{ analysis: analysis.id }}>
              Refine solutions
            </Link>
          </Button>
          <DownloadReportButton meta={meta} result={analysis.result} />
        </div>
      </div>
      <AnalysisView meta={meta} result={analysis.result} />
    </div>
  );
}
