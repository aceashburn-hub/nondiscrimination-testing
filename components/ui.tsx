import type { PlanRun, Status, TestResult } from "@/engine/types";

const LABEL: Record<string, string> = {
  pass: "Pass", fail: "Fail", review: "Review", flag: "Flag", exempt: "Exempt", na: "N/A", borderline: "Borderline",
};

export function StatusPill({ status, children }: { status: Status | PlanRun["verdict"]; children?: React.ReactNode }) {
  return <span className={`pill s-${status}`}>{children ?? LABEL[status]}</span>;
}

export const money = (n: number) =>
  Math.abs(n) >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : Math.abs(n) >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`;

export function fmt(v: number | null, unit: TestResult["unit"]) {
  if (v == null) return "–";
  if (unit === "%") return `${v.toFixed(2)}%`;
  if (unit === "$") return money(v);
  if (unit === "ratio") return v.toFixed(2);
  return v.toLocaleString();
}

export const signed = (m: number | null) => (m == null ? "–" : `${m > 0 ? "+" : ""}${m.toFixed(2)}`);

export function failCount(run: PlanRun) {
  return run.counts.fail;
}

export function verdictText(run: PlanRun) {
  const counted = run.results.filter((r) => r.countsTowardVerdict).length;
  if (run.verdict === "fail") return `Fails ${run.counts.fail} of ${counted}`;
  if (run.verdict === "borderline") return `Borderline, ${run.counts.review + run.counts.flag} to review`;
  return `Passes all ${counted}`;
}
