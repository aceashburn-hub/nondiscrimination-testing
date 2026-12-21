// Shared types for the test engine. The engine is pure TypeScript with no I/O,
// so the same code runs on the server, in the browser (what-if) and in tests.

export type Domain = "retirement" | "health" | "both";

/** pass/fail are statutory outcomes; review and flag need a human look; exempt and na mean the test does not bite. */
export type Status = "pass" | "fail" | "review" | "flag" | "exempt" | "na";

export type CensusRow = Record<string, string | number | null>;

export interface Plan {
  id: string;
  name: string;
  kind: "retirement" | "health";
  planYear: number;
  employer?: string;
  type: string;
  design: string;
  safeHarbor?: boolean;
  matchExempt?: boolean;
  crossTested?: boolean;
  selfInsured?: boolean;
  provisions: { Section: string; Provision: string; Description: string }[];
  designReview: { Design_Feature: string; Protected_Class_Authority: string; Observation: string; Preliminary_Finding: string }[];
  census: CensusRow[];
  source: "sample" | "user";
}

export interface IrsLimits {
  planYear: number;
  deferral402g: number;
  additions415c: number;
  comp401a17: number;
  hceComp: number;
  keyOfficerComp: number;
  healthFsa: number;
}

export interface TestResult {
  testId: string;
  countsTowardVerdict?: boolean;
  name: string;
  citation: string;
  status: Status;
  /** Headline value: the HCE average, a ratio, a share, or a violation count. */
  metric: number | null;
  /** Comparison value where one exists, such as the NHCE average. */
  comparison: number | null;
  limit: number | null;
  unit: "%" | "$" | "count" | "ratio";
  /** Points of headroom before the test fails. Negative means it fails by that much. */
  margin: number | null;
  summary: string;
  details?: Record<string, unknown>;
}

export interface TestContext {
  plan: Plan;
  census: CensusRow[];
  limits: IrsLimits;
}

export interface TestDefinition {
  id: string;
  name: string;
  shortName: string;
  citation: string;
  domain: Domain;
  category: "statutory" | "limit" | "fairness" | "design";
  appliesTo: (plan: Plan) => boolean;
  /** False for tests that are alternatives inside another test (the three 105(h) eligibility tests). */
  countsTowardVerdict?: boolean;
  run: (ctx: TestContext) => TestResult;
}

export interface PlanRun {
  planId: string;
  planName: string;
  kind: Plan["kind"];
  results: TestResult[];
  verdict: "pass" | "fail" | "borderline";
  counts: Record<Status, number>;
  tightest: TestResult | null;
}
