import type { TestDefinition } from "../types";
import { fourFifths, result, yes } from "../util";

/** Number of flagged plan terms at which the design review counts as a failure. */
export const DESIGN_FAIL_AT = 3;

export const impactEligibility: TestDefinition = {
  id: "fourfifths-eligibility",
  name: "Four-fifths screen: eligibility",
  shortName: "4/5ths eligibility",
  citation: "Title VII / ADEA four-fifths screen",
  domain: "both",
  category: "fairness",
  appliesTo: () => true,
  run({ plan, census }) {
    const excl = plan.kind === "retirement" ? "Excludable_410b" : "Excludable_105h";
    const rows = fourFifths(census.filter((r) => !yes(r[excl])), (r) => yes(r.Eligible));
    const flagged = rows.filter((r) => r.flagged);
    const worst = rows.length ? Math.min(...rows.map((r) => r.impactRatio)) : 1;
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      {
        metric: worst,
        unit: "ratio",
        limit: 0.8,
        margin: Math.round((worst - 0.8) * 1000) / 10,
        status: flagged.length ? "flag" : "pass",
        summary: flagged.length
          ? `${flagged.length} groups are eligible at under 80% of the top group's rate: ${flagged.map((f) => f.group).join(", ")}.`
          : "Every group's eligibility rate is at least 80% of the top group's.",
        details: { groups: rows },
      },
    );
  },
};

export const impactEnrollment: TestDefinition = {
  id: "fourfifths-enrollment",
  name: "Four-fifths screen: enrollment",
  shortName: "4/5ths enrollment",
  citation: "Title VII / ADEA four-fifths screen",
  domain: "health",
  category: "fairness",
  appliesTo: (p) => p.kind === "health",
  run({ census }) {
    const rows = fourFifths(census.filter((r) => yes(r.Eligible)), (r) => yes(r.Enrolled));
    const flagged = rows.filter((r) => r.flagged);
    const worst = rows.length ? Math.min(...rows.map((r) => r.impactRatio)) : 1;
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      {
        metric: worst,
        unit: "ratio",
        limit: 0.8,
        margin: Math.round((worst - 0.8) * 1000) / 10,
        status: flagged.length ? "flag" : "pass",
        summary: flagged.length
          ? `Among eligible employees, ${flagged.map((f) => f.group).join(", ")} enroll at under 80% of the top group's rate.`
          : "Enrollment rates are within four-fifths across groups.",
        details: { groups: rows },
      },
    );
  },
};

export const designReview: TestDefinition = {
  id: "design-review",
  name: "Plan design review",
  shortName: "Design",
  citation: "ACA 1557, ADA, ADEA, MHPAEA, GINA",
  domain: "health",
  category: "design",
  appliesTo: (p) => p.kind === "health",
  run({ plan }) {
    const items = plan.designReview.map((d) => ({ feature: d.Design_Feature, authority: d.Protected_Class_Authority, observation: d.Observation, finding: d.Preliminary_Finding }));
    const flags = items.filter((i) => i.finding.startsWith("FLAG"));
    const reviews = items.filter((i) => i.finding.startsWith("REVIEW"));
    return result(
      { testId: this.id, name: this.name, citation: this.citation },
      {
        metric: flags.length,
        unit: "count",
        limit: 0,
        // Several flagged terms make the design a failure; one or two need review by counsel.
        status: flags.length >= DESIGN_FAIL_AT ? "fail" : flags.length ? "flag" : reviews.length ? "review" : "pass",
        summary: flags.length ? `${flags.length} plan terms flagged: ${flags.map((f) => f.feature).join("; ")}.` : reviews.length ? `${reviews.length} plan terms need review.` : "No plan terms flagged.",
        details: { items },
      },
    );
  },
};

export const fairnessTests = [impactEligibility, impactEnrollment, designReview];
