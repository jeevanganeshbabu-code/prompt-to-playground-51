import type { AnalysisResult } from "./analysis-core";

export interface ReportMeta {
  productName: string;
  productDescription: string;
  proposedFeature: string;
  sector: string;
  countries: string[];
  jurisdictions: string;
  dataProcessing: string;
  createdAt: string;
}

// The built-in PDF font only covers Western European characters.
const clean = (text: string) =>
  text
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x09\x0A\x20-\x7E\u00A0-\u00FF]/g, "?");

export async function downloadReport(meta: ReportMeta, result: AnalysisResult) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 48;
  const width = doc.internal.pageSize.getWidth() - margin * 2;
  const bottom = doc.internal.pageSize.getHeight() - margin;
  let y = margin;

  const write = (text: string, size: number, style: "normal" | "bold" = "normal", gap = 6) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(clean(text), width) as string[];
    for (const line of lines) {
      if (y + size > bottom) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += size * 1.35;
    }
    y += gap;
  };
  const heading = (text: string) => {
    y += 8;
    write(text, 14, "bold", 4);
  };
  const para = (text: string) => write(text, 10);
  const src = (id: string) => {
    const s = result.sources.find((x) => x.id === id);
    return s ? `${s.name}, ${s.section} (${s.country})` : id;
  };

  write("LEXFORGE Compliance Report", 20, "bold", 2);
  write(`${meta.productName} - generated ${new Date(meta.createdAt).toLocaleDateString("en-GB")}`, 10);
  if (result.isDemo) write("FICTIONAL DEMO DATA - the company and all results in this report are simulated.", 10, "bold");
  write("Decision support only. This report is not legal advice. AI interpretations are marked as such; check every cited source against the official text.", 9);

  heading("1. Executive Summary");
  para(`Overall risk: ${result.overallRisk.toUpperCase()}`);
  para(`AI interpretation: ${result.executiveSummary}`);

  heading("2. Product Details");
  para(`Product: ${meta.productName}`);
  para(`Description: ${meta.productDescription}`);
  para(`Proposed feature: ${meta.proposedFeature}`);
  para(`Business sector: ${meta.sector}`);
  para(`Data processing: ${meta.dataProcessing}`);

  heading("3. Jurisdictions");
  para(`Countries: ${meta.countries.join(", ")}`);
  if (meta.jurisdictions) para(`Specific jurisdictions: ${meta.jurisdictions}`);
  if (result.uncoveredCountries.length) para(`No library source was available for: ${result.uncoveredCountries.join(", ")}. These countries were not analysed.`);
  for (const j of result.jurisdictions) para(`${j.country} [${j.riskLevel} risk] - ${j.position}${j.sourceIds.length ? ` Sources: ${j.sourceIds.join(", ")}.` : " No source cited."}`);

  heading("4. Applicable Regulations");
  if (!result.applicable.length) para("None identified from the library.");
  for (const a of result.applicable) para(`[${a.sourceId}] ${src(a.sourceId)} - ${a.relevance}`);

  heading("5. Identified Conflicts");
  if (!result.conflicts.length) para("No conflicts identified from the retrieved sources.");
  for (const c of result.conflicts) {
    write(`${c.code} - ${c.title} [${c.riskLevel} risk]`, 11, "bold", 2);
    para(`Sources: ${c.sourceIds.map((id) => `[${id}] ${src(id)}`).join("; ")}`);
    para(`AI interpretation: ${c.description}`);
    para(`Suggested resolution: ${c.resolution}`);
  }

  heading("6. Risk Assessment");
  const count = (l: string) => result.conflicts.filter((c) => c.riskLevel === l).length;
  para(`High: ${count("high")}   Medium: ${count("medium")}   Low: ${count("low")}`);
  for (const u of result.uncertainties) para(`Uncertainty: ${u}`);

  heading("7. Technical Recommendations");
  if (!result.solutions.length) para("None generated.");
  for (const s of result.solutions) {
    write(`${s.title} (${s.category})`, 11, "bold", 2);
    para(s.description);
    para(`Obligations addressed: ${s.obligationsAddressed}`);
    if (s.conflictCodes.length) para(`Conflicts addressed: ${s.conflictCodes.join(", ")}`);
    para(`Remaining risk: ${s.residualRisk}`);
  }

  heading("8. Source References");
  for (const s of result.sources) {
    write(`[${s.id}] ${s.name} - ${s.section}`, 10, "bold", 2);
    para(`${s.country} | Authority: ${s.authority || "not recorded"} | Effective: ${s.effectiveDate ?? "not recorded"} | Status: ${s.status.toUpperCase()}${s.isDemo ? " | DEMO" : ""}`);
    para(`${s.textType === "summary" ? "Paraphrased summary (not statutory text)" : "Text as entered"}: ${s.text}`);
    para(`Official source: ${s.url || "not recorded"}`);
  }

  const slug = meta.productName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "report";
  doc.save(`lexforge-${slug}.pdf`);
}
