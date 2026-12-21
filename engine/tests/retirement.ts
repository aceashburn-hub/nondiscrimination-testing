import type { CensusRow, TestDefinition } from "../types";
import { adpLimit, avgRate, num, result, round, share, yes } from "../util";

const isRet = (p: { kind: string }) => p.kind === "retirement";
const eligible = (c: CensusRow[]) => c.filter((r) => yes(r.Eligible));
const acpAmount = (r: CensusRow) => num(r["Employer_Match_$"]) + num(r["After_Tax_$"]);

export const adp: TestDefinition = {
  id: "adp",
  name: "ADP test",
  shortName: "ADP",
  citation: "IRC 401(k)(3)",
  domain: "retirement",
  category: "statutory",
  appliesTo: isRet,
  run({ plan, census }) {
    const E = eligible(census);
    const h = avgRate(E.filter((r) => yes(r.HCE)), (r) => num(r["Elective_Deferral_$"]));
    const n = avgRate(E.filter((r) => !yes(r.HCE)), (r) => num(r["Elective_Deferral_$"]));
    const lim = adpLimit(n);
    const base = { testId: this.id, name: this.name, citation: this.citation };
    const common = { metric: round(h, 2), comparison: round(n, 2), limit: round(lim, 2), margin: round(lim - h, 2) };
    if (plan.safeHarbor)
      return result(base, { ...common, status: "exempt", summary: "Safe harbor plan, so ADP testing is not required." });
    return result(base, {
      ...common,
      status: h <= lim ? "pass" : "fail",
      summary: `HCEs defer ${h.toFixed(2)}% of pay vs ${n.toFixed(2)}% for NHCEs; the HCE limit is ${lim.toFixed(2)}%.`,
    });
  },
};

export const acp: TestDefinition = {
  id: "acp",
  name: "ACP test",
  shortName: "ACP",
  citation: "IRC 401(m)",
  domain: "retirement",
  category: "statutory",
  appliesTo: isRet,
  run({ plan, census }) {
    const E = eligible(census);
    const h = avgRate(E.filter((r) => yes(r.HCE)), acpAmount);
    const n = avgRate(E.filter((r) => !yes(r.HCE)), acpAmount);
    const lim = adpLimit(n);
    const base = { testId: this.id, name: this.name, citation: this.citation };
    const common = { metric: round(h, 2), comparison: round(n, 2), limit: round(lim, 2), margin: round(lim - h, 2) };
    const afterTax = E.reduce((a, r) => a + num(r["After_Tax_$"]), 0);
    if (plan.safeHarbor && afterTax === 0 && plan.matchExempt)
      return result(base, { ...common, status: "exempt", summary: "Safe harbor match with no after-tax money, so ACP testing is not required." });
    if (E.reduce((a, r) => a + acpAmount(r), 0) === 0)
      return result(base, { ...common, margin: null, status: "na", summary: "No match or after-tax contributions." });
    return result(base, {
      ...common,
      status: h <= lim ? "pass" : "fail",
      summary: `HCE match and after-tax rate ${h.toFixed(2)}% vs ${n.toFixed(2)}% for NHCEs; the HCE limit is ${lim.toFixed(2)}%.`,
    });
  },
};

export const coverage: TestDefinition = {
  id: "coverage-410b",
  name: "Coverage ratio percentage",
  shortName: "410(b)",
  citation: "IRC 410(b)",
  domain: "retirement",
  category: "statutory",
  appliesTo: isRet,
  run({ census }) {
    const P = census.filter((r) => !yes(r.Excludable_410b));
    const hr = share(P.filter((r) => yes(r.HCE)), (r) => yes(r.Eligible));
    const nr = share(P.filter((r) => !yes(r.HCE)), (r) => yes(r.Eligible));
    const ratio = hr ? (nr / hr) * 100 : 100;
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      {
        metric: round(ratio, 1),
        comparison: round(hr * 100, 1),
        limit: 70,
        margin: round(ratio - 70, 1),
        status: ratio >= 70 ? "pass" : "fail",
        summary:
          ratio >= 70
            ? `${(nr * 100).toFixed(1)}% of NHCEs are covered vs ${(hr * 100).toFixed(1)}% of HCEs, a ${ratio.toFixed(1)}% ratio.`
            : `Ratio of ${ratio.toFixed(1)}% is under 70%. The average benefit test is the fallback.`,
      },
    );
  },
};

export const limit402g: TestDefinition = {
  id: "limit-402g",
  name: "402(g) deferral limit",
  shortName: "402(g)",
  citation: "IRC 402(g)",
  domain: "retirement",
  category: "limit",
  appliesTo: isRet,
  run({ census, limits }) {
    const v = census.filter((r) => num(r["Elective_Deferral_$"]) > limits.deferral402g).length;
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      { metric: v, unit: "count", limit: limits.deferral402g, status: v ? "fail" : "pass", summary: `${v} employees over the $${limits.deferral402g.toLocaleString()} limit, excluding catch-up.` },
    );
  },
};

export const limit415c: TestDefinition = {
  id: "limit-415c",
  name: "415(c) annual additions",
  shortName: "415(c)",
  citation: "IRC 415(c)",
  domain: "retirement",
  category: "limit",
  appliesTo: isRet,
  run({ census, limits }) {
    const v = census.filter((r) => {
      const add = ["Elective_Deferral_$", "Employer_Match_$", "After_Tax_$", "SH_Nonelective_$", "Profit_Sharing_$"].reduce((a, k) => a + num(r[k]), 0);
      return add > Math.min(num(r.Compensation_2026), limits.additions415c) + 0.5;
    }).length;
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      { metric: v, unit: "count", limit: limits.additions415c, status: v ? "fail" : "pass", summary: `${v} employees over the lesser of pay or $${limits.additions415c.toLocaleString()}.` },
    );
  },
};

export const topHeavy: TestDefinition = {
  id: "top-heavy",
  name: "Top-heavy status",
  shortName: "Top-heavy",
  citation: "IRC 416",
  domain: "retirement",
  category: "statutory",
  appliesTo: isRet,
  run({ plan, census }) {
    const bal = (r: CensusRow) => num(r.Account_Balance_12_31_2025);
    const tot = census.reduce((a, r) => a + bal(r), 0);
    const keys = census.filter((r) => yes(r.Key_Employee));
    const th = tot ? keys.reduce((a, r) => a + bal(r), 0) / tot : 0;
    const isTh = th > 0.6;
    const keyRate = Math.max(0, ...keys.map((r) => num(r["Elective_Deferral_$"]) / num(r.Plan_Comp_401a17)));
    const req = Math.min(0.03, keyRate);
    const empC = (r: CensusRow) => num(r["Employer_Match_$"]) + num(r["SH_Nonelective_$"]) + num(r["Profit_Sharing_$"]);
    const exemptSh = plan.safeHarbor && !plan.crossTested;
    const short =
      isTh && !exemptSh
        ? census.filter((r) => !yes(r.Key_Employee) && yes(r.Eligible) && empC(r) / num(r.Plan_Comp_401a17) < req - 1e-9).length
        : 0;
    const pct = th * 100;
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      {
        metric: round(pct, 1),
        limit: 60,
        margin: round(60 - pct, 1),
        status: isTh && short ? "fail" : "pass",
        summary: isTh
          ? `Top-heavy: key employees hold ${pct.toFixed(1)}% of balances. ${short} non-key employees are below the ${(req * 100).toFixed(1)}% minimum.`
          : `Not top-heavy: key employees hold ${pct.toFixed(1)}% of balances.`,
        details: { topHeavy: isTh, shortOfMinimum: short, requiredRate: req },
      },
    );
  },
};

const allocRate = (r: CensusRow) => (num(r["SH_Nonelective_$"]) + num(r["Profit_Sharing_$"])) / num(r.Plan_Comp_401a17);

export const gateway: TestDefinition = {
  id: "a4-gateway",
  name: "401(a)(4) gateway",
  shortName: "Gateway",
  citation: "Treas. Reg. 1.401(a)(4)-8",
  domain: "retirement",
  category: "statutory",
  appliesTo: (p) => isRet(p) && !!p.crossTested,
  run({ census }) {
    const E = eligible(census);
    const top = Math.max(...E.filter((r) => yes(r.HCE)).map(allocRate));
    const gate = Math.min(0.05, top / 3);
    const low = E.filter((r) => !yes(r.HCE)).map(allocRate);
    const below = low.filter((a) => a < gate - 1e-9).length;
    const minN = Math.min(...low);
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      {
        metric: round(top * 100, 2),
        comparison: round(minN * 100, 2),
        limit: round(gate * 100, 2),
        margin: round((minN - gate) * 100, 2),
        status: below ? "fail" : "pass",
        summary: below
          ? `${below} NHCEs get less than the ${(gate * 100).toFixed(2)}% gateway minimum.`
          : `Every NHCE gets at least the ${(gate * 100).toFixed(2)}% gateway minimum.`,
      },
    );
  },
};

export const rateGroups: TestDefinition = {
  id: "a4-rate-groups",
  name: "401(a)(4) rate-group test",
  shortName: "Rate groups",
  citation: "Treas. Reg. 1.401(a)(4)-2",
  domain: "retirement",
  category: "statutory",
  appliesTo: (p) => isRet(p) && !!p.crossTested,
  run({ census }) {
    // Simplified EBAR: 7.5% interest, annuity factor 10.5, normal retirement age 65.
    const ebar = (r: CensusRow) => (allocRate(r) * 1.075 ** (65 - Math.min(num(r.Age), 65))) / 10.5;
    const P = census.filter((r) => !yes(r.Excludable_410b));
    const nhTot = P.filter((r) => !yes(r.HCE)).length;
    const hTot = P.filter((r) => yes(r.HCE)).length;
    let worst = 9.9;
    let fails = 0;
    for (const h of P.filter((r) => yes(r.HCE) && yes(r.Eligible))) {
      const g = P.filter((r) => ebar(r) >= ebar(h) - 1e-12);
      const hr = g.filter((r) => yes(r.HCE)).length / hTot;
      const nr = g.filter((r) => !yes(r.HCE)).length / nhTot;
      const q = hr ? nr / hr : 1;
      worst = Math.min(worst, q);
      if (q < 0.7) fails++;
    }
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      {
        metric: round(worst * 100, 1),
        limit: 70,
        margin: round(worst * 100 - 70, 1),
        status: fails ? "fail" : "pass",
        summary: fails
          ? `${fails} HCE rate groups fall under the 70% ratio; the lowest is ${(worst * 100).toFixed(1)}%. The average benefit test may still apply.`
          : `Every rate group passes; the lowest ratio is ${(worst * 100).toFixed(1)}%.`,
      },
    );
  },
};

export const retirementTests = [adp, acp, coverage, limit402g, limit415c, topHeavy, gateway, rateGroups];
