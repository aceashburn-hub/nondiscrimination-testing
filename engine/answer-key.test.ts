// Checks every engine result against the answer key that shipped with the
// synthetic sample plans (data/answer-key.json, 87 expected results).
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { runPlan } from "./run";
import type { Plan, Status, TestResult } from "./types";
import type { ImpactRow } from "./util";

const DATA = join(__dirname, "..", "data");
const plans: Plan[] = readdirSync(join(DATA, "plans")).map((f) => JSON.parse(readFileSync(join(DATA, "plans", f), "utf8")));
const key: { planId: string; test: string; metric: number | null; nhce: number | null; limit: number | null; result: string }[] = JSON.parse(
  readFileSync(join(DATA, "answer-key.json"), "utf8"),
);

const ROUTES: [RegExp, string][] = [
  [/^ADP/, "adp"],
  [/^ACP/, "acp"],
  [/^Coverage - Ratio/, "coverage-410b"],
  [/^402\(g\)/, "limit-402g"],
  [/^415\(c\)/, "limit-415c"],
  [/^Top-heavy/, "top-heavy"],
  [/gateway/, "a4-gateway"],
  [/rate groups/, "a4-rate-groups"],
  [/^105\(h\)$|OVERALL/, "105h-overall"],
  [/70%\/80%/, "105h-70-80"],
  [/70% test/, "105h-70"],
  [/classification/, "105h-class"],
  [/Benefits test/, "105h-benefits"],
  [/^125\(g\)/, "125-eligibility"],
  [/^125\(b\)\(1\)/, "125-contributions"],
  [/^125\(b\)\(2\)/, "125-key-25"],
  [/^HSA/, "hsa-comparability"],
];

function expectedStatus(r: string): Status {
  const u = r.toUpperCase();
  if (u.startsWith("EXEMPT")) return "exempt";
  if (u.startsWith("N/A")) return "na";
  if (u.startsWith("NOT TOP-HEAVY")) return "pass";
  if (u.includes("FAIL")) return "fail";
  if (u.startsWith("REVIEW")) return "review";
  return "pass";
}

const runs = new Map(plans.map((p) => [p.id, runPlan(p)]));
const close = (a: number | null, b: number | null, tol: number) => expect(Math.abs((a ?? 0) - (b ?? 0))).toBeLessThanOrEqual(tol);

describe("engine matches the sample answer key", () => {
  it("loads all 10 plans and 87 expected results", () => {
    expect(plans).toHaveLength(10);
    expect(key).toHaveLength(87);
  });

  for (const k of key) {
    it(`${k.planId}: ${k.test}`, () => {
      const run = runs.get(k.planId)!;
      const get = (id: string) => run.results.find((r) => r.testId === id) as TestResult;

      const impact = k.test.match(/^Disparate impact \((.+?)\): (.+) - (.+)$/);
      if (impact) {
        const id = impact[1].toLowerCase().startsWith("enrollment") ? "fourfifths-enrollment" : "fourfifths-eligibility";
        const groups = get(id).details!.groups as ImpactRow[];
        const g = groups.find((x) => x.protectedClass === impact[2] && x.group === impact[3])!;
        expect(g.flagged).toBe(true);
        close(g.rate, k.metric, 0.0005);
        return;
      }
      const design = k.test.match(/^Design review: (.+)$/);
      if (design) {
        const items = get("design-review").details!.items as { feature: string; finding: string }[];
        expect(items.find((i) => i.feature === design[1])?.finding).toMatch(/^FLAG/);
        return;
      }

      const route = ROUTES.find(([re]) => re.test(k.test));
      expect(route, `no route for ${k.test}`).toBeTruthy();
      const r = get(route![1]);
      expect(r.status).toBe(expectedStatus(k.result));
      if (route![1] === "coverage-410b") return close(r.metric, k.nhce, 0.05);
      if (["adp", "acp", "a4-gateway"].includes(r.testId)) {
        close(r.metric, k.metric, 0.005);
        close(r.comparison, k.nhce, 0.005);
        close(r.limit, k.limit, 0.005);
        return;
      }
      if (k.metric != null && r.metric != null) close(r.metric, k.metric, 0.05);
    });
  }

  it("gives each plan its designed overall outcome", () => {
    const designed: Record<string, string> = { R1: "pass", R2: "fail", R3: "pass", R4: "fail", R5: "fail", H1: "pass", H2: "fail", H3: "fail", H4: "fail", H5: "borderline" };
    for (const [id, v] of Object.entries(designed)) expect(`${id} ${runs.get(id)!.verdict}`).toBe(`${id} ${v}`);
  });
});
