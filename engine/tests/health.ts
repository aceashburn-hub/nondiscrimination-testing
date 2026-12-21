import type { CensusRow, TestContext, TestDefinition } from "../types";
import { num, result, round, share, str, yes } from "../util";

const isHealth = (p: { kind: string }) => p.kind === "health";
const isSelfInsured = (p: { kind: string; selfInsured?: boolean }) => isHealth(p) && !!p.selfInsured;
const TIERS = ["Employee Only", "Employee + Spouse", "Employee + Child(ren)", "Family"];

function eligibility105h({ census }: TestContext) {
  const pop = census.filter((r) => !yes(r.Excludable_105h));
  const el = share(pop, (r) => yes(r.Eligible));
  const enrolledOfElig = share(pop.filter((r) => yes(r.Eligible)), (r) => yes(r.Enrolled));
  const eH = share(pop.filter((r) => yes(r.HCI_105h)), (r) => yes(r.Eligible));
  const eN = share(pop.filter((r) => !yes(r.HCI_105h)), (r) => yes(r.Eligible));
  return { el, enrolledOfElig, eH, eN, classRatio: eH ? eN / eH : 1 };
}

export const h105Seventy: TestDefinition = {
  id: "105h-70",
  countsTowardVerdict: false,
  name: "105(h) eligibility: 70% test",
  shortName: "105(h) 70%",
  citation: "IRC 105(h)(3)(A)(i)",
  domain: "health",
  category: "statutory",
  appliesTo: isSelfInsured,
  run(ctx) {
    const { el } = eligibility105h(ctx);
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      { metric: round(el * 100, 1), limit: 70, margin: round(el * 100 - 70, 1), status: el >= 0.7 ? "pass" : "fail", summary: `${(el * 100).toFixed(1)}% of non-excludable employees are eligible; 70% is required.` },
    );
  },
};

export const h105SeventyEighty: TestDefinition = {
  id: "105h-70-80",
  countsTowardVerdict: false,
  name: "105(h) eligibility: 70% / 80% test",
  shortName: "105(h) 70/80",
  citation: "IRC 105(h)(3)(A)(ii)",
  domain: "health",
  category: "statutory",
  appliesTo: isSelfInsured,
  run(ctx) {
    const { el, enrolledOfElig } = eligibility105h(ctx);
    const ok = el >= 0.7 && enrolledOfElig >= 0.8;
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      { metric: round(enrolledOfElig * 100, 1), limit: 80, margin: round(enrolledOfElig * 100 - 80, 1), status: ok ? "pass" : "fail", summary: `${(enrolledOfElig * 100).toFixed(1)}% of eligible employees participate; 80% is required, with 70% eligible.` },
    );
  },
};

export const h105Classification: TestDefinition = {
  id: "105h-class",
  countsTowardVerdict: false,
  name: "105(h) nondiscriminatory classification",
  shortName: "105(h) class",
  citation: "IRC 105(h)(3)(A)(iii)",
  domain: "health",
  category: "statutory",
  appliesTo: isSelfInsured,
  run(ctx) {
    const { classRatio, eH, eN } = eligibility105h(ctx);
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      { metric: round(classRatio * 100, 1), limit: 70, margin: round(classRatio * 100 - 70, 1), status: classRatio >= 0.7 ? "pass" : "review", summary: `Indicative ratio: ${(eN * 100).toFixed(1)}% of non-HCIs eligible vs ${(eH * 100).toFixed(1)}% of HCIs. The real test also weighs facts and circumstances.` },
    );
  },
};

export const h105Overall: TestDefinition = {
  id: "105h-overall",
  name: "105(h) eligibility: overall",
  shortName: "105(h)",
  citation: "IRC 105(h)(3)",
  domain: "health",
  category: "statutory",
  appliesTo: isHealth,
  run(ctx) {
    const base = { testId: this.id, name: this.name, citation: this.citation };
    if (!ctx.plan.selfInsured) return result(base, { status: "na", summary: "Fully insured plan, so 105(h) does not apply." });
    const { el, enrolledOfElig, classRatio } = eligibility105h(ctx);
    const ok = el >= 0.7 || (el >= 0.7 && enrolledOfElig >= 0.8) || classRatio >= 0.7;
    return result(base, { metric: round(el * 100, 1), limit: 70, margin: round(el * 100 - 70, 1), status: ok ? "pass" : "fail", summary: ok ? "Passes at least one of the three eligibility tests." : "Fails all three eligibility tests." });
  },
};

export const h105Benefits: TestDefinition = {
  id: "105h-benefits",
  name: "105(h) benefits test",
  shortName: "105(h) benefits",
  citation: "IRC 105(h)(4)",
  domain: "health",
  category: "statutory",
  appliesTo: isSelfInsured,
  run({ census }) {
    const opts = (rows: CensusRow[]) => new Set(rows.filter((r) => yes(r.Enrolled)).map((r) => str(r.Plan_Option)));
    const nhci = opts(census.filter((r) => !yes(r.HCI_105h)));
    const hciOnly = [...opts(census.filter((r) => yes(r.HCI_105h)))].filter((o) => !nhci.has(o)).sort();
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      { metric: hciOnly.length, unit: "count", limit: 0, status: hciOnly.length ? "fail" : "pass", summary: hciOnly.length ? `Only highly compensated people use: ${hciOnly.join(", ")}.` : "Everyone uses the same benefit options.", details: { hciOnly } },
    );
  },
};

export const s125Eligibility: TestDefinition = {
  id: "125-eligibility",
  name: "Section 125 eligibility",
  shortName: "125 eligibility",
  citation: "IRC 125(g)(1)",
  domain: "health",
  category: "statutory",
  appliesTo: isHealth,
  run({ census }) {
    const e1 = share(census.filter((r) => yes(r.HCE_125)), (r) => yes(r.Eligible));
    const e2 = share(census.filter((r) => !yes(r.HCE_125)), (r) => yes(r.Eligible));
    const rp = e1 ? e2 / e1 : 1;
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      { metric: round(rp * 100, 1), limit: 70, margin: round(rp * 100 - 70, 1), status: rp >= 0.7 ? "pass" : "review", summary: `${(e2 * 100).toFixed(1)}% of non-HCEs are eligible vs ${(e1 * 100).toFixed(1)}% of HCEs, a ${(rp * 100).toFixed(1)}% ratio.` },
    );
  },
};

export const s125Contributions: TestDefinition = {
  id: "125-contributions",
  name: "Section 125 contributions and benefits",
  shortName: "125 contributions",
  citation: "IRC 125(b)(1)",
  domain: "health",
  category: "statutory",
  appliesTo: isHealth,
  run({ census }) {
    const bad: string[] = [];
    const empShare = (rows: CensusRow[]) => rows.reduce((a, r) => a + num(r["Employer_Premium_$"]) / num(r["Total_Premium_$"]), 0) / rows.length;
    for (const t of TIERS) {
      const inTier = census.filter((r) => r.Coverage_Tier === t && yes(r.Enrolled));
      const a = inTier.filter((r) => yes(r.HCE_125));
      const b = inTier.filter((r) => !yes(r.HCE_125));
      if (a.length >= 3 && b.length >= 3) {
        const sa = empShare(a), sb = empShare(b);
        if (sa - sb > 0.005) bad.push(`${t}: HCEs ${(sa * 100).toFixed(1)}% vs others ${(sb * 100).toFixed(1)}%`);
      }
    }
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      { metric: bad.length, unit: "count", limit: 0, status: bad.length ? "fail" : "pass", summary: bad.length ? `Employer pays a richer share for HCEs. ${bad.join("; ")}.` : "Employer share of premium is not richer for HCEs in any tier.", details: { tiers: bad } },
    );
  },
};

export const s125KeyConcentration: TestDefinition = {
  id: "125-key-25",
  name: "Key employee 25% concentration",
  shortName: "Key 25%",
  citation: "IRC 125(b)(2)",
  domain: "health",
  category: "statutory",
  appliesTo: isHealth,
  run({ census }) {
    const amt = (r: CensusRow) => num(r["Cafeteria_NonTaxable_$"]);
    const tot = census.reduce((a, r) => a + amt(r), 0);
    const key = census.filter((r) => yes(r.Key_Employee)).reduce((a, r) => a + amt(r), 0);
    const kc = tot ? (key / tot) * 100 : 0;
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      { metric: round(kc, 1), limit: 25, margin: round(25 - kc, 1), status: kc <= 25 ? "pass" : "fail", summary: `Key employees receive $${Math.round(key).toLocaleString()} of $${Math.round(tot).toLocaleString()} in tax-free benefits (${kc.toFixed(1)}%).` },
    );
  },
};

export const hsaComparability: TestDefinition = {
  id: "hsa-comparability",
  name: "HSA comparability",
  shortName: "HSA",
  citation: "IRC 4980G",
  domain: "health",
  category: "statutory",
  appliesTo: isHealth,
  run({ census }) {
    const base = { testId: this.id, name: this.name, citation: this.citation };
    const hs = census.filter((r) => str(r.Plan_Option).includes("HDHP") && yes(r.Enrolled));
    if (!hs.length) return result(base, { status: "na", summary: "No HDHP/HSA enrollees." });
    const groups = new Map<string, number[]>();
    for (const r of hs) {
      const k = `${r.Employment_Status === "Full-time" ? "Full-time" : "Part-time"} / ${r.Coverage_Tier}`;
      groups.set(k, [...(groups.get(k) ?? []), num(r["Employer_HSA_$"])]);
    }
    const viol = [...groups].filter(([, v]) => new Set(v).size > 1).map(([k, v]) => `${k}: $${Math.min(...v)} to $${Math.max(...v)}`);
    const exposure = viol.length ? 0.35 * hs.reduce((a, r) => a + num(r["Employer_HSA_$"]), 0) : 0;
    return result(base, {
      metric: viol.length,
      unit: "count",
      limit: 0,
      status: viol.length ? "fail" : "pass",
      summary: viol.length ? `Employer HSA amounts differ within ${viol.length} comparable groups. Excise tax exposure is about $${Math.round(exposure).toLocaleString()}.` : "Employer HSA amounts are uniform within each comparable group.",
      details: { groups: viol, exposure },
    });
  },
};

export const healthTests = [h105Overall, h105Seventy, h105SeventyEighty, h105Classification, h105Benefits, s125Eligibility, s125Contributions, s125KeyConcentration, hsaComparability];
