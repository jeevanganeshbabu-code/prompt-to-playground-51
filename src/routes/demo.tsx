import { createFileRoute, Link } from "@tanstack/react-router";
import { AnalysisView, DownloadReportButton } from "@/components/analysis-view";
import { AuthCta } from "@/components/auth-cta";
import { Logo } from "@/components/logo";
import { demoMeta, demoResult } from "@/lib/demo-data";

const title = "Demo scenario – LEXFORGE";
const description = "A fictional global cloud company processing customer data across the EU, US and China: analysis, conflicts, comparison, workaround and report.";

export const Route = createFileRoute("/demo")({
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
  component: Demo,
});

function Demo() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <Link to="/">
          <Logo />
        </Link>
        <AuthCta signedOutLabel="Sign in" />
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs text-electric">Demo scenario</p>
            <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">{demoMeta.productName}</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{demoMeta.productDescription}</p>
          </div>
          <DownloadReportButton meta={demoMeta} result={demoResult} />
        </div>
        <AnalysisView meta={demoMeta} result={demoResult} />
      </main>
    </div>
  );
}
