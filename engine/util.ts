import type { CensusRow, Status, TestResult } from "./types";

export const yes = (v: unknown) => v === "Y";
export const num = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0);
export const str = (v: unknown) => (v == null ? "" : String(v));

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const share = (rows: CensusRow[], pred: (r: CensusRow) => boolean) =>
  rows.length ? rows.filter(pred).length / rows.length : 0;
export const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;

/** ADP/ACP limit on the HCE average: max(1.25 x NHCE, min(NHCE + 2, 2 x NHCE)). */
export const adpLimit = (n: number) => Math.max(1.25 * n, Math.min(n + 2, 2 * n));

/** Average of each row's amount as a percent of plan compensation. */
export const avgRate = (rows: CensusRow[], amount: (r: CensusRow) => number) =>
  mean(rows.map((r) => (amount(r) / num(r.Plan_Comp_401a17)) * 100));

export function result(
  base: Pick<TestResult, "testId" | "name" | "citation">,
  r: Partial<TestResult> & { status: Status; summary: string },
): TestResult {
  return { metric: null, comparison: null, limit: null, unit: "%", margin: null, ...base, ...r };
}

export const RACES = [
  "White",
  "Black or African American",
  "Hispanic or Latino",
  "Asian",
  "Two or More Races",
  "Other (AIAN/NHPI)",
];

export interface ImpactRow {
  protectedClass: string;
  group: string;
  n: number;
  rate: number;
  impactRatio: number;
  flagged: boolean;
}

/** Four-fifths screen: each group's rate of `flag` over the highest group's rate. Groups under 15 people are skipped. */
export function fourFifths(rows: CensusRow[], flag: (r: CensusRow) => boolean): ImpactRow[] {
  const out: ImpactRow[] = [];
  const grp = (name: string, labels: string[], member: (r: CensusRow, l: string) => boolean) => {
    const rates: [string, number, number][] = [];
    for (const l of labels) {
      const sub = rows.filter((r) => member(r, l));
      if (sub.length >= 15) rates.push([l, round(share(sub, flag), 4), sub.length]);
    }
    if (rates.length < 2) return;
    const best = Math.max(...rates.map((x) => x[1]));
    for (const [l, rt, n] of rates) {
      const ratio = best > 0 ? rt / best : 1;
      out.push({ protectedClass: name, group: l, n, rate: rt, impactRatio: round(ratio, 4), flagged: ratio < 0.8 });
    }
  };
  grp("Sex", ["Female", "Male"], (r, l) => r.Gender === l);
  grp("Race/Ethnicity", RACES, (r, l) => r.Race_Ethnicity === l);
  grp("Age", ["40+", "Under 40"], (r, l) => (num(r.Age) >= 40) === (l === "40+"));
  grp("Disability", ["Y", "N"], (r, l) => r.Disability_Self_ID === l);
  return out;
}
