import type { AnalysisResult, SourceRef } from "./analysis-core";

// Fictional demo scenario. The company and every result are simulated; the cited
// provisions mirror unverified paraphrased entries from the starter library.
const src = (id: string, name: string, country: string, authority: string, section: string, text: string, url: string, effectiveDate: string | null): SourceRef => ({
  id, regulationId: null, name, country, authority, section, text, textType: "summary", url, effectiveDate, status: "unverified", isDemo: true,
});

export const demoMeta = {
  productName: "NimbusGrid Unified Analytics (fictional)",
  productDescription:
    "NimbusGrid is a made-up global cloud provider. Its analytics service gives enterprise customers one dashboard over usage and customer data from every region.",
  proposedFeature:
    "Copy customer records from EU, US and China regions into a single analytics cluster in the United States so reports cover all regions at once.",
  sector: "Cloud & SaaS",
  countries: ["European Union", "United States", "China"],
  jurisdictions: "None",
  dataProcessing:
    "Names, emails, account identifiers and usage logs of end customers. Collected in each region, replicated nightly to a US cluster, accessed by US support engineers.",
  createdAt: "2026-12-01T09:00:00.000Z",
};

export const demoResult: AnalysisResult = {
  isDemo: true,
  generatedAt: demoMeta.createdAt,
  overallRisk: "high",
  executiveSummary:
    "Simulated result. Centralising all regions in one US cluster appears to pull against transfer limits in the EU and China entries, while the US entry may expose the centralised data to disclosure orders. A region-first design with aggregated, de-identified reporting looks like the most defensible route.",
  uncoveredCountries: [],
  sources: [
    src("S1", "General Data Protection Regulation (EU) 2016/679", "European Union", "European Data Protection Board and national supervisory authorities", "Article 44 – General principle for transfers", "Personal data may be transferred to a third country only when the conditions of Chapter V are met.", "https://eur-lex.europa.eu/eli/reg/2016/679/oj", "2018-05-25"),
    src("S2", "General Data Protection Regulation (EU) 2016/679", "European Union", "European Data Protection Board and national supervisory authorities", "Article 48 – Transfers or disclosures not authorised by Union law", "A third-country court or administrative order requiring disclosure is recognised only if based on an international agreement.", "https://eur-lex.europa.eu/eli/reg/2016/679/oj", "2018-05-25"),
    src("S3", "Clarifying Lawful Overseas Use of Data (CLOUD) Act", "United States", "U.S. Department of Justice", "18 U.S.C. § 2713", "Covered providers must disclose data in their possession, custody or control regardless of where it is stored.", "https://www.congress.gov/bill/115th-congress/house-bill/1625", "2018-03-23"),
    src("S4", "Personal Information Protection Law (PIPL)", "China", "Cyberspace Administration of China", "Article 38 – Conditions for providing personal information abroad", "Providing personal information outside China requires meeting one of the listed conditions.", "http://www.npc.gov.cn/", "2021-11-01"),
    src("S5", "Personal Information Protection Law (PIPL)", "China", "Cyberspace Administration of China", "Article 40 – Domestic storage", "Certain operators and large-volume handlers must store personal information collected in China domestically.", "http://www.npc.gov.cn/", "2021-11-01"),
  ],
  applicable: [
    { sourceId: "S1", relevance: "Nightly replication of EU customer records to the US appears to be a transfer to a third country." },
    { sourceId: "S2", relevance: "May limit how the provider can respond to a non-EU disclosure order covering EU data." },
    { sourceId: "S3", relevance: "A US-controlled cluster is likely to fall within the provider's possession, custody or control." },
    { sourceId: "S4", relevance: "Copying records collected in China to the US appears to be providing personal information abroad." },
    { sourceId: "S5", relevance: "May require domestic storage depending on the provider's classification and volumes." },
  ],
  jurisdictions: [
    { country: "European Union", position: "Transfer appears permitted only with a Chapter V mechanism in place; foreign disclosure orders are constrained.", riskLevel: "high", sourceIds: ["S1", "S2"] },
    { country: "United States", position: "No transfer limit in the retrieved entry, but centralised data may be reachable by disclosure orders.", riskLevel: "medium", sourceIds: ["S3"] },
    { country: "China", position: "Export appears conditional, and domestic storage may be mandatory for this provider.", riskLevel: "high", sourceIds: ["S4", "S5"] },
  ],
  conflicts: [
    { code: "CF-001", title: "US disclosure reach vs EU limits on foreign orders", description: "Once EU records sit in the US cluster, a US order may require disclosure that the EU entry appears not to recognise without an international agreement.", riskLevel: "high", sourceIds: ["S2", "S3"], resolution: "Keep EU personal data in an EU-operated region and send only aggregated, de-identified metrics to the central cluster." },
    { code: "CF-002", title: "Central US analytics vs storage in China", description: "A single US cluster appears incompatible with domestic storage if the provider meets the thresholds, and export would still need one of the listed conditions.", riskLevel: "high", sourceIds: ["S4", "S5"], resolution: "Run analytics for China data inside a China region and export nothing at record level." },
    { code: "CF-003", title: "Uniform replication vs EU transfer conditions", description: "Replicating every region the same way may transfer EU data without a mechanism matched to that transfer.", riskLevel: "medium", sourceIds: ["S1"], resolution: "Gate replication per region behind a recorded transfer mechanism and a transfer assessment." },
  ],
  solutions: [
    { title: "Region-pinned storage with federated queries", category: "Regional data storage", description: "Each region keeps its own records. The dashboard sends the query to every region and merges only the aggregated answers.", obligationsAddressed: "Avoids record-level transfer under S1 and S4, and domestic storage under S5.", conflictCodes: ["CF-001", "CF-002", "CF-003"], residualRisk: "Small aggregates can still identify people; apply minimum group sizes." },
    { title: "Customer-held encryption keys per region", category: "Privacy-preserving architecture", description: "Encrypt regional data with keys the provider's US entity cannot use.", obligationsAddressed: "Narrows what is in the provider's control for S3 and supports S2.", conflictCodes: ["CF-001"], residualRisk: "Whether this takes data outside 'control' is untested and needs counsel." },
    { title: "Region-scoped support access with audit trail", category: "Audit logging", description: "Support staff reach only their own region; every cross-region request is approved and logged.", obligationsAddressed: "Creates evidence for transfer decisions under S1 and S4.", conflictCodes: ["CF-003"], residualRisk: "Logs prove what happened but do not make a transfer lawful." },
  ],
  uncertainties: [
    "All five cited entries are unverified paraphrases. Check them against the official text.",
    "Whether NimbusGrid meets the thresholds in S5 depends on facts not provided.",
    "This is a simulated illustration, not legal advice.",
  ],
};
