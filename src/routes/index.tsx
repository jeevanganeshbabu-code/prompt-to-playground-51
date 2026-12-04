import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, FileText, GitCompareArrows, Lightbulb, ScanSearch, ShieldCheck } from "lucide-react";
import { AuthCta } from "@/components/auth-cta";
import { RiskBadge, StatusBadge } from "@/components/badges";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

const title = "LEXFORGE – Cross-Jurisdictional Regulatory Conflict Resolver";
const description =
  "Check a product feature against regulations in several countries, see where they conflict and get technical ways to resolve it, with every claim tied to a source.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: ScanSearch, title: "Compliance Analyzer", text: "Describe a feature and the countries you ship to. LEXFORGE retrieves the matching regulations and compares them." },
  { icon: GitCompareArrows, title: "Conflict Resolver", text: "Every conflict gets an ID, a risk level, the provisions involved and a suggested way out." },
  { icon: Lightbulb, title: "Solution Generator", text: "Regional storage, data segregation, access control, audit logging: each with what it fixes and what risk stays." },
  { icon: BookOpen, title: "Regulatory Database", text: "A searchable library with authority, section, effective date, official source and verification status." },
  { icon: FileText, title: "PDF Reports", text: "Download a report with the summary, conflicts, risk assessment, recommendations and source references." },
  { icon: ShieldCheck, title: "Built to be checked", text: "The AI may only cite what is in your library. Unverified and outdated sources are flagged, never hidden." },
];

function Landing() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link to="/">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" className="hidden sm:inline-flex">
            <Link to="/demo">View demo</Link>
          </Button>
          <AuthCta signedOutLabel="Sign in" />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <section className="grid items-center gap-10 py-12 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div className="rise-in">
            <p className="inline-flex rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs text-muted-foreground">
              Cross-jurisdictional regulatory conflict resolver
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
              One feature. Many countries. <span className="text-gradient">See where the rules collide.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
              LEXFORGE checks a product feature against the regulations of every market you name, shows the conflicts between them and proposes technical designs that hold up.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <AuthCta size="lg" signedOutLabel="Start an analysis" />
              <Button asChild variant="outline" size="lg">
                <Link to="/demo">See the demo scenario</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">Decision support for compliance teams. Not legal advice.</p>
          </div>

          <div className="glass rise-in p-5 shadow-glow sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-muted-foreground">CF-001 · demo</span>
              <RiskBadge level="high" />
            </div>
            <h2 className="mt-3 text-lg font-semibold">Disclosure reach vs limits on foreign orders</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Centralising records in one region may expose them to an order the home jurisdiction appears not to recognise.
            </p>
            <div className="mt-4 space-y-2">
              {[
                ["S2", "European Union", "Article 48"],
                ["S3", "United States", "18 U.S.C. § 2713"],
              ].map(([id, country, section]) => (
                <div key={id} className="flex items-center justify-between gap-3 rounded-lg bg-secondary/50 px-3 py-2 text-sm">
                  <span className="min-w-0 truncate">
                    <span className="mr-2 font-mono text-xs text-electric">{id}</span>
                    {country} · {section}
                  </span>
                  <StatusBadge status="unverified" />
                </div>
              ))}
            </div>
            <p className="mt-4 rounded-lg border border-electric/30 bg-electric/10 p-3 text-sm">
              <span className="font-medium text-electric">Suggested resolution: </span>
              keep records in-region and send only aggregated, de-identified metrics to the central cluster.
            </p>
            <p className="mt-3 text-xs text-muted-foreground">Fictional demo data.</p>
          </div>
        </section>

        <section className="py-10">
          <h2 className="text-2xl font-semibold sm:text-3xl">Everything from question to report</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title: t, text }) => (
              <div key={t} className="glass p-5 transition-transform duration-300 hover:-translate-y-1">
                <span className="flex size-10 items-center justify-center rounded-lg bg-brand-gradient">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 font-semibold">{t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="py-10">
          <div className="glass grid gap-6 p-6 sm:p-8 lg:grid-cols-3">
            {[
              ["1", "Describe the feature", "Product, feature, sector, countries and how data is processed."],
              ["2", "Review the conflicts", "A side-by-side view of each country, with sources and their verification status."],
              ["3", "Ship the workaround", "Pick the technical solutions, download the report and hand it to counsel."],
            ].map(([n, t, text]) => (
              <div key={n}>
                <span className="text-gradient font-display text-4xl font-semibold">{n}</span>
                <h3 className="mt-2 font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="py-12 text-center">
          <h2 className="text-2xl font-semibold sm:text-3xl">Run your first analysis in minutes</h2>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <AuthCta size="lg" signedOutLabel="Create your account" />
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        LEXFORGE supports compliance decisions. It does not provide legal advice.
      </footer>
    </div>
  );
}
