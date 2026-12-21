import { REGISTRY } from "./registry";
import { limitsFor } from "./limits";
import type { CensusRow, Plan, PlanRun, Status, TestResult } from "./types";

const ZERO = (): Record<Status, number> => ({ pass: 0, fail: 0, review: 0, flag: 0, exempt: 0, na: 0 });

/** Run every applicable test on a plan. Pass `census` to test a what-if copy without touching the plan. */
export function runPlan(plan: Plan, census: CensusRow[] = plan.census): PlanRun {
  const ctx = { plan, census, limits: limitsFor(plan.planYear) };
  const results: TestResult[] = REGISTRY.filter((t) => t.appliesTo(plan)).map((t) => ({
    ...t.run(ctx),
    countsTowardVerdict: t.countsTowardVerdict !== false,
  }));
  const counted = results.filter((r) => r.countsTowardVerdict);
  const counts = ZERO();
  for (const r of counted) counts[r.status]++;
  const scored = counted.filter((r) => r.margin != null && (r.status === "pass" || r.status === "fail" || r.status === "review") && r.unit === "%");
  const tightest = [...scored].sort((a, b) => (a.margin as number) - (b.margin as number))[0] ?? null;
  // Any counted failure fails the plan; otherwise a review item or fairness flag makes it borderline.
  const verdict: PlanRun["verdict"] = counts.fail ? "fail" : counts.review || counts.flag ? "borderline" : "pass";
  return { planId: plan.id, planName: plan.name, kind: plan.kind, results, verdict, counts, tightest };
}
