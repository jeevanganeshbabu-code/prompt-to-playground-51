import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, AlertOctagon, CheckCircle2, GitCompareArrows, ListChecks } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState, PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { dashboardStats } from "@/lib/dashboard-stats";
import { appHead } from "@/lib/head";
import { analysesQuery, conflictsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => appHead("Dashboard", "Your analyses, open conflicts and risk by jurisdiction."),
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(analysesQuery), context.queryClient.ensureQueryData(conflictsQuery)]);
  },
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Dashboard,
});

const tooltipStyle = {
  backgroundColor: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  color: "var(--foreground)",
  fontSize: 12,
};
const axis = { fill: "var(--muted-foreground)", fontSize: 12 };

function Dashboard() {
  const { data: analyses } = useSuspenseQuery(analysesQuery);
  const { data: conflicts } = useSuspenseQuery(conflictsQuery);
  const stats = dashboardStats(analyses.length, conflicts);

  const cards = [
    { label: "Total Analyses", value: stats.totalAnalyses, icon: ListChecks, tone: "text-electric" },
    { label: "Active Conflicts", value: stats.activeConflicts, icon: GitCompareArrows, tone: "text-risk-medium" },
    { label: "High-Risk Regulations", value: stats.highRiskRegulations, icon: AlertOctagon, tone: "text-risk-high" },
    { label: "Resolved Conflicts", value: stats.resolvedConflicts, icon: CheckCircle2, tone: "text-risk-low" },
  ];
  const riskData = [
    { name: "High", value: stats.byRisk.high, color: "var(--risk-high)" },
    { name: "Medium", value: stats.byRisk.medium, color: "var(--risk-medium)" },
    { name: "Low", value: stats.byRisk.low, color: "var(--risk-low)" },
  ];
  const activity = [
    ...analyses.map((a) => ({ when: a.created_at, text: `Analysis run: ${a.product_name}`, id: a.id })),
    ...conflicts
      .filter((c) => c.resolved_at)
      .map((c) => ({ when: c.resolved_at ?? c.created_at, text: `Resolved ${c.conflict_code}: ${c.title}`, id: c.analysis_id })),
  ]
    .sort((a, b) => b.when.localeCompare(a.when))
    .slice(0, 8);

  return (
    <div>
      <PageHeader title="Dashboard" description="Where your features stand across the jurisdictions you've analysed.">
        <Button asChild variant="brand">
          <Link to="/analyzer">New analysis</Link>
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="glass p-5 transition-transform duration-300 hover:-translate-y-1">
            <Icon className={`size-5 ${tone}`} />
            <p className="mt-3 font-display text-3xl font-semibold">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{label}</p>
          </div>
        ))}
      </div>

      {analyses.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="No analyses yet" text="Run your first analysis to fill this dashboard, or look at the fictional demo scenario to see what a result looks like.">
            <Button asChild variant="brand">
              <Link to="/analyzer">Run an analysis</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/demo">View demo</Link>
            </Button>
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <div className="glass p-5">
              <h2 className="font-semibold">Compliance Risk</h2>
              <p className="text-xs text-muted-foreground">Open conflicts by risk level</p>
              {stats.activeConflicts === 0 ? (
                <p className="py-16 text-center text-sm text-muted-foreground">No open conflicts.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={riskData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={95} paddingAngle={3} stroke="none">
                      {riskData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: "var(--foreground)" }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="glass p-5">
              <h2 className="font-semibold">Jurisdiction Comparison</h2>
              <p className="text-xs text-muted-foreground">Open conflicts involving each country</p>
              {stats.byCountry.length === 0 ? (
                <p className="py-16 text-center text-sm text-muted-foreground">No open conflicts.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={stats.byCountry} margin={{ top: 16, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="country" tick={axis} tickLine={false} axisLine={false} interval={0} tickFormatter={(v: string) => (v.length > 12 ? `${v.slice(0, 11)}…` : v)} />
                    <YAxis allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--accent)", opacity: 0.4 }} />
                    <Bar dataKey="high" name="High" stackId="r" fill="var(--risk-high)" />
                    <Bar dataKey="medium" name="Medium" stackId="r" fill="var(--risk-medium)" />
                    <Bar dataKey="low" name="Low" stackId="r" fill="var(--risk-low)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="glass mt-4 p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <Activity className="size-4 text-electric" /> Recent Activities
            </h2>
            <ul className="mt-3 divide-y divide-border">
              {activity.map((a, i) => (
                <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-sm">
                  <Link to="/results/$id" params={{ id: a.id }} className="truncate hover:text-electric">
                    {a.text}
                  </Link>
                  <span className="text-xs text-muted-foreground">{new Date(a.when).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
