import { AlertTriangle, Download, ExternalLink, FlaskConical, Info } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DemoBadge, RiskBadge, StatusBadge } from "@/components/badges";
import { Button } from "@/components/ui/button";
import type { AnalysisResult, SourceRef } from "@/lib/analysis-core";
import { downloadReport, type ReportMeta } from "@/lib/report-pdf";

export function SourceChips({ ids, sources }: { ids: string[]; sources: SourceRef[] }) {
  if (ids.length === 0) return <span className="text-xs text-muted-foreground">No source cited</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {ids.map((id) => {
        const s = sources.find((x) => x.id === id);
        return (
          <a
            key={id}
            href={`#source-${id}`}
            className="rounded-md border border-border bg-secondary/60 px-2 py-0.5 font-mono text-xs text-electric hover:bg-accent"
            title={s ? `${s.name}, ${s.section}` : id}
          >
            {id}
          </a>
        );
      })}
    </div>
  );
}

export function DownloadReportButton({ meta, result, variant = "brand" }: { meta: ReportMeta; result: AnalysisResult; variant?: "brand" | "outline" }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant={variant}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await downloadReport(meta, result);
          toast.success("Report downloaded");
        } catch (e) {
          console.error(e);
          toast.error("The report could not be created");
        } finally {
          setBusy(false);
        }
      }}
    >
      <Download /> {busy ? "Preparing…" : "Download PDF"}
    </Button>
  );
}

const Section = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => (
  <section className="mt-8">
    <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h2 className="text-xl font-semibold">{title}</h2>
      {note ? <span className="text-xs text-muted-foreground">{note}</span> : null}
    </div>
    {children}
  </section>
);

export function AnalysisView({ meta, result }: { meta: ReportMeta; result: AnalysisResult }) {
  return (
    <div>
      {result.isDemo ? (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-electric/40 bg-electric/10 p-4 text-sm">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-electric" />
          <p>
            <strong>Fictional demo data.</strong> The company, the scenario and every result on this page are simulated to show how LEXFORGE works. Nothing here is legal advice.
          </p>
        </div>
      ) : null}

      <div className="glass p-6">
        <div className="flex flex-wrap items-center gap-2">
          <RiskBadge level={result.overallRisk} />
          {result.isDemo ? <DemoBadge /> : null}
          <span className="text-xs text-muted-foreground">
            {meta.sector} · {new Date(meta.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
          </span>
        </div>
        <h2 className="mt-3 text-xl font-semibold">Executive summary</h2>
        <p className="mt-1 text-xs text-muted-foreground">AI interpretation of the cited sources</p>
        <p className="mt-2 text-sm leading-relaxed">{result.executiveSummary}</p>
        <dl className="mt-5 grid gap-4 border-t border-border pt-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Proposed feature</dt>
            <dd className="mt-1">{meta.proposedFeature}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Data processing</dt>
            <dd className="mt-1">{meta.dataProcessing}</dd>
          </div>
        </dl>
      </div>

      {result.uncoveredCountries.length > 0 ? (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-risk-medium/40 bg-risk-medium/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-risk-medium" />
          <p>
            Not analysed: <strong>{result.uncoveredCountries.join(", ")}</strong>. Your regulation library has no entries for these countries, so nothing could be cited. Add their regulations and run the analysis again.
          </p>
        </div>
      ) : null}

      <Section title="Jurisdiction comparison" note="AI interpretation">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {result.jurisdictions.map((j) => (
            <div key={j.country} className="glass p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="min-w-0 truncate font-semibold">{j.country}</h3>
                <RiskBadge level={j.riskLevel} className="shrink-0" />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{j.position}</p>
              <div className="mt-3">
                <SourceChips ids={j.sourceIds} sources={result.sources} />
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title={`Conflicts (${result.conflicts.length})`} note="Each conflict cites the library entries it rests on">
        {result.conflicts.length === 0 ? (
          <p className="glass p-5 text-sm text-muted-foreground">No conflicts were identified from the retrieved sources. That is not a finding that none exist.</p>
        ) : (
          <div className="space-y-4">
            {result.conflicts.map((c) => (
              <article key={c.code} className="glass p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">{c.code}</span>
                  <RiskBadge level={c.riskLevel} />
                </div>
                <h3 className="mt-2 font-semibold">{c.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{c.description}</p>
                <p className="mt-3 rounded-lg bg-secondary/50 p-3 text-sm">
                  <span className="font-medium text-electric">Suggested resolution: </span>
                  {c.resolution}
                </p>
                <div className="mt-3">
                  <SourceChips ids={c.sourceIds} sources={result.sources} />
                </div>
              </article>
            ))}
          </div>
        )}
      </Section>

      <Section title="Technical solutions" note="What each addresses, and what risk remains">
        {result.solutions.length === 0 ? (
          <p className="glass p-5 text-sm text-muted-foreground">No solutions were generated.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {result.solutions.map((s, i) => (
              <article key={`${s.title}-${i}`} className="glass p-5">
                <span className="text-xs font-medium text-electric">{s.category}</span>
                <h3 className="mt-1 font-semibold">{s.title}</h3>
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
        )}
      </Section>

      <Section title="Sources" note="Facts come from these library entries; check each against its official source">
        <div className="space-y-3">
          {result.sources.map((s) => {
            const relevance = result.applicable.find((a) => a.sourceId === s.id)?.relevance;
            return (
              <article key={s.id} id={`source-${s.id}`} className="glass scroll-mt-24 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-electric">{s.id}</span>
                  <StatusBadge status={s.status} />
                  {s.isDemo ? <DemoBadge /> : null}
                  <span className="text-xs text-muted-foreground">{s.country}</span>
                </div>
                <h3 className="mt-2 font-semibold">{s.name}</h3>
                <p className="text-sm text-muted-foreground">{s.section}</p>
                <p className="mt-2 text-sm">
                  <span className="text-xs text-muted-foreground">{s.textType === "summary" ? "Paraphrased summary, not statutory text: " : "Text as entered: "}</span>
                  {s.text}
                </p>
                {relevance ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Why it applies (AI interpretation): </span>
                    {relevance}
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">Retrieved, but not judged applicable to this feature.</p>
                )}
                {s.url ? (
                  <a href={s.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs text-electric hover:underline">
                    Official source <ExternalLink className="size-3" />
                  </a>
                ) : null}
              </article>
            );
          })}
        </div>
      </Section>

      <Section title="Uncertainty">
        <ul className="glass space-y-2 p-5 text-sm">
          {result.uncertainties.map((u, i) => (
            <li key={i} className="flex items-start gap-2">
              <Info className="mt-0.5 size-4 shrink-0 text-risk-medium" />
              <span className="text-muted-foreground">{u}</span>
            </li>
          ))}
          <li className="flex items-start gap-2">
            <Info className="mt-0.5 size-4 shrink-0 text-risk-medium" />
            <span className="text-muted-foreground">LEXFORGE supports decisions; it does not give legal advice. Have counsel review before you ship.</span>
          </li>
        </ul>
      </Section>
    </div>
  );
}
