import { AlertTriangle, CheckCircle2, Clock, FlaskConical } from "lucide-react";
import type { RiskLevel, SourceFlag } from "@/lib/analysis-core";
import { cn } from "@/lib/utils";

const pill = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap";

const riskClass: Record<RiskLevel, string> = {
  high: "border-risk-high/40 bg-risk-high/15 text-risk-high",
  medium: "border-risk-medium/40 bg-risk-medium/15 text-risk-medium",
  low: "border-risk-low/40 bg-risk-low/15 text-risk-low",
};
const riskLabel: Record<RiskLevel, string> = { high: "High risk", medium: "Medium risk", low: "Low risk" };

export function RiskBadge({ level, className }: { level: RiskLevel; className?: string }) {
  return (
    <span className={cn(pill, riskClass[level], className)}>
      <span className="size-1.5 rounded-full bg-current" />
      {riskLabel[level]}
    </span>
  );
}

export function StatusBadge({ status }: { status: SourceFlag }) {
  if (status === "verified")
    return (
      <span className={cn(pill, riskClass.low)}>
        <CheckCircle2 className="size-3" /> Verified
      </span>
    );
  if (status === "outdated")
    return (
      <span className={cn(pill, riskClass.high)}>
        <Clock className="size-3" /> Outdated
      </span>
    );
  return (
    <span className={cn(pill, riskClass.medium)}>
      <AlertTriangle className="size-3" /> Unverified
    </span>
  );
}

export function DemoBadge() {
  return (
    <span className={cn(pill, "border-electric/40 bg-electric/15 text-electric")}>
      <FlaskConical className="size-3" /> Fictional demo data
    </span>
  );
}
