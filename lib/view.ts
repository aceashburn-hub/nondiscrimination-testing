// Turns engine runs into the numbers the pages show. Pure, so pages and tests share it.
import type { Plan, PlanRun } from "@/engine/types";
import type { MarginRow } from "@/components/charts";

export type Filter = "all" | "retirement" | "health";
export const filterOf = (v: unknown): Filter => (v === "retirement" || v === "health" ? v : "all");

export function overview(plans: Plan[], runs: PlanRun[], f: Filter = "all") {
  const idx = runs.map((r, i) => i).filter((i) => f === "all" || plans[i].kind === f);
  const P = idx.map((i) => plans[i]), R = idx.map((i) => runs[i]);
  const tests = R.flatMap((r) => r.results.filter((x) => x.countsTowardVerdict));
  const margins: MarginRow[] = R.map((r) => ({ id: r.planId, name: r.planName, margin: r.tightest?.margin ?? null, test: r.tightest?.name ?? "" }));
  const verdicts = { pass: R.filter((r) => r.verdict === "pass").length, borderline: R.filter((r) => r.verdict === "borderline").length, fail: R.filter((r) => r.verdict === "fail").length };
  const employees = P.reduce((a, p) => a + p.census.length, 0);
  return {
    plans: P, runs: R, margins, verdicts, employees,
    kpis: [
      { label: "Plans tested", value: String(R.length), badge: `${employees.toLocaleString()} employees`, tone: "na", spark: P.map((p) => p.census.length) },
      { label: "Tests run", value: String(tests.length), badge: `${tests.filter((t) => t.status === "pass" || t.status === "exempt").length} pass`, tone: "pass", spark: R.map((r) => r.results.length) },
      { label: "Plans failing", value: String(verdicts.fail), badge: `${tests.filter((t) => t.status === "fail").length} failed tests`, tone: "fail", spark: R.map((r) => r.counts.fail) },
      { label: "Needs review", value: String(verdicts.borderline), badge: `${tests.filter((t) => t.status === "review" || t.status === "flag").length} flags`, tone: "review", spark: R.map((r) => r.counts.review + r.counts.flag) },
    ],
  };
}
