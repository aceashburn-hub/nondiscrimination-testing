// Deterministic advisor: for each failing or flagged test, list corrective options
// with a cost computed from the census. The AI memo (lib/ai.ts) only explains these;
// it never invents numbers. To add advice for a test, add an entry to PLAYBOOK.
import { runPlan } from "@/engine/run";
import { adpLimit, mean, num, yes } from "@/engine/util";
import { autoEnroll } from "@/lib/whatif";
import type { CensusRow, Plan, PlanRun, TestResult } from "@/engine/types";

export interface Fix {
  title: string;
  cost: number | null;
  affects: string;
  outcome: string;
  detail: string;
}
export interface Advice {
  testId: string;
  testName: string;
  status: TestResult["status"];
  summary: string;
  fixes: Fix[];
}

const rate = (amt: (r: CensusRow) => number) => (r: CensusRow) => (amt(r) / num(r.Plan_Comp_401a17)) * 100;
const deferral = (r: CensusRow) => num(r["Elective_Deferral_$"]);
const contrib = (r: CensusRow) => num(r["Employer_Match_$"]) + num(r["After_Tax_$"]);

/** NHCE average needed so the limit reaches `h`: the cheaper of the 1.25x and the +2 / 2x tests. */
const nhceNeeded = (h: number) => Math.min(h / 1.25, Math.max(h - 2, h / 2));

/** Cap the highest HCE rates until the HCE average meets `limit`; return the cap and the dollars over it. */
function level(hces: CensusRow[], amt: (r: CensusRow) => number, limit: number) {
  const rates = hces.map(rate(amt));
  let lo = 0, hi = Math.max(0, ...rates);
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (mean(rates.map((x) => Math.min(x, mid))) > limit) hi = mid;
    else lo = mid;
  }
  let refund = 0, people = 0;
  hces.forEach((r, i) => {
    if (rates[i] > lo) {
      refund += ((rates[i] - lo) / 100) * num(r.Plan_Comp_401a17);
      people++;
    }
  });
  return { cap: lo, refund, people };
}

function contributionFixes(plan: Plan, amt: (r: CensusRow) => number, test: "ADP" | "ACP"): Fix[] {
  const E = plan.census.filter((r) => yes(r.Eligible));
  const H = E.filter((r) => yes(r.HCE)), N = E.filter((r) => !yes(r.HCE));
  const h = mean(H.map(rate(amt))), n = mean(N.map(rate(amt))), lim = adpLimit(n);
  if (h <= lim) return [];
  const lv = level(H, amt, lim);
  const gap = nhceNeeded(h) - n;
  const nComp = N.reduce((a, r) => a + num(r.Plan_Comp_401a17), 0);
  const allComp = E.reduce((a, r) => a + num(r.Plan_Comp_401a17), 0);
  const zero = N.filter((r) => amt(r) === 0).length;
  const fixes: Fix[] = [
    {
      title: test === "ADP" ? "Refund excess deferrals" : "Distribute excess aggregate contributions",
      cost: lv.refund,
      affects: `${lv.people} HCEs`,
      outcome: `${test} passes`,
      detail: `Level the highest HCE rates down to ${lv.cap.toFixed(2)}% of pay and return $${Math.round(lv.refund).toLocaleString()} to HCEs (taxable to them). Cheapest for the employer; do it within 2.5 months after year end to avoid the 10% excise tax.`,
    },
    {
      title: test === "ADP" ? "QNEC to NHCEs" : "QMAC to NHCEs",
      cost: (gap / 100) * nComp,
      affects: `${N.length} NHCEs`,
      outcome: `${test} passes`,
      detail: `A uniform ${gap.toFixed(2)}% of pay to every eligible NHCE lifts their average to ${(n + gap).toFixed(2)}%, which clears an HCE average of ${h.toFixed(2)}%. HCEs keep their savings.`,
    },
  ];
  if (test === "ADP") {
    fixes.push({
      title: "Safe harbor 3%, next year",
      cost: 0.03 * allComp,
      affects: `${E.length} eligible employees, per year`,
      outcome: "ADP and ACP exempt",
      detail: "A 3% nonelective contribution to everyone eligible removes ADP testing, and ACP testing for the match, from next plan year. A recurring cost, not a one-time correction.",
    });
    const ae = runPlan(plan, autoEnroll(plan.census, 3)).results.find((r) => r.testId === "adp");
    if (ae)
      fixes.push({
        title: "Auto-enroll at 3%",
        cost: null,
        affects: `${zero} non-contributing NHCEs`,
        outcome: ae.status === "pass" ? "ADP passes" : `ADP margin ${ae.margin! > 0 ? "+" : ""}${ae.margin!.toFixed(2)} points`,
        detail: `Re-running ADP with the ${zero} non-savers auto-enrolled at 3% (10% opt out) gives an NHCE average of ${ae.comparison!.toFixed(2)}%. Low direct cost; takes effect from the next plan year.`,
      });
  }
  return fixes;
}

export const adpFixes = (plan: Plan) => contributionFixes(plan, deferral, "ADP");

type Play = (plan: Plan, r: TestResult) => Fix[];
const text = (title: string, outcome: string, detail: string, affects = "Plan design"): Fix => ({ title, cost: null, affects, outcome, detail });

const PLAYBOOK: Record<string, Play> = {
  adp: (p) => adpFixes(p),
  acp: (p) => contributionFixes(p, contrib, "ACP"),
  "coverage-410b": (p, r) => {
    const P = p.census.filter((x) => !yes(x.Excludable_410b));
    const H = P.filter((x) => yes(x.HCE)), N = P.filter((x) => !yes(x.HCE));
    const hRate = H.length ? H.filter((x) => yes(x.Eligible)).length / H.length : 1;
    const need = Math.max(0, Math.ceil(0.7 * hRate * N.length) - N.filter((x) => yes(x.Eligible)).length);
    return [
      text("Extend eligibility to more NHCEs", "410(b) passes", `Cover at least ${need} more non-excludable NHCEs to reach a 70% ratio (now ${r.metric?.toFixed(1)}%).`, `${need} NHCEs`),
      text("Run the average benefit test", "May pass", "If the classification is reasonable, the average benefit percentage test can still satisfy 410(b)."),
    ];
  },
  "limit-402g": () => [text("Return excess deferrals by April 15", "402(g) corrected", "Distribute each excess plus earnings by April 15 of the next year; payroll should stop deferrals at the annual limit.", "Affected participants")],
  "limit-415c": () => [text("Return or forfeit excess annual additions", "415(c) corrected", "Correct under EPCRS: return after-tax and deferrals first, then forfeit employer money. Add a payroll check against the limit.", "Affected participants")],
  "top-heavy": (_p, r) => {
    const d = r.details as { shortOfMinimum?: number; requiredRate?: number } | undefined;
    return [text("Top-heavy minimum for non-key employees", "Top-heavy corrected", `Contribute ${d?.requiredRate ?? 3}% of pay to the ${d?.shortOfMinimum ?? "non-key"} employees below the minimum. Safe harbor nonelective plans meet this automatically.`, `${d?.shortOfMinimum ?? "Non-key"} employees`)];
  },
  "a4-gateway": () => [text("Give NHCEs the gateway minimum", "Gateway passes", "Raise each NHCE allocation to the lesser of 5% of pay or one-third of the highest HCE rate.", "NHCEs below the gateway")],
  "a4-rate-groups": () => [text("Rebalance allocation groups", "Rate groups pass", "Raise the NHCE groups' allocation rates or merge groups so each HCE rate group passes 410(b).", "Allocation groups")],
  "105h-overall": () => [
    text("Expand eligibility", "105(h) eligibility passes", "Remove the class or service exclusions so at least 70% of non-excludable employees are eligible."),
    text("Move to a fully insured plan", "105(h) does not apply", "105(h) applies only to self-insured plans; an insured arrangement removes the test."),
  ],
  "105h-benefits": () => [text("Offer the same options to everyone eligible", "105(h) benefits passes", "Open the executive-only option to all eligible employees, or fold its extra benefits into a fully insured policy.")],
  "125-eligibility": () => [text("Extend cafeteria plan eligibility", "125 eligibility passes", "Let excluded classes make pre-tax premium elections; this usually costs little and lowers payroll tax.")],
  "125-contributions": () => [text("Equalize the employer premium share", "125 contributions passes", "Use the same employer percentage of premium in each coverage tier for HCEs and non-HCEs.")],
  "125-key-25": () => [text("Limit key employee benefits", "Key 25% passes", "Cap key employees' pre-tax elections, or treat the excess as taxable wages for the year.")],
  "hsa-comparability": () => [text("Make employer HSA amounts uniform", "4980G passes", "Use the same dollar amount or the same percentage of deductible within each comparable group, and make up the shortfall by February 28.")],
  "fourfifths-eligibility": () => [text("Review the eligibility rule's job-relatedness", "Screen cleared or documented", "The four-fifths screen is not a legal test. Document a business reason for the exclusion, or broaden eligibility.")],
  "fourfifths-enrollment": () => [text("Target enrollment outreach", "Screen cleared or documented", "Lower-enrolling groups often face cost barriers; review the employee premium share and run targeted enrollment.")],
  "design-review": () => [text("Have counsel review the flagged terms", "Design risk lowered", "Remove or justify each flagged exclusion under ACA 1557, the ADA, the ADEA, MHPAEA and GINA.")],
};

export function advise(plan: Plan, run: PlanRun = runPlan(plan)): Advice[] {
  return run.results
    .filter((r) => r.countsTowardVerdict && (r.status === "fail" || r.status === "review" || r.status === "flag"))
    .map((r) => ({ testId: r.testId, testName: r.name, status: r.status, summary: r.summary, fixes: PLAYBOOK[r.testId]?.(plan, r) ?? [] }));
}
