// What-if levers. Each lever returns a changed copy of the census; the real engine
// then re-runs on it, so a what-if result is computed exactly like a live result.
import { num, yes } from "@/engine/util";
import type { CensusRow } from "@/engine/types";

/** Cap every HCE's elective deferrals at `capPct` of plan compensation. */
export function capHceDeferrals(census: CensusRow[], capPct: number): CensusRow[] {
  return census.map((r) => {
    if (!yes(r.HCE)) return r;
    const cap = (num(r.Plan_Comp_401a17) * capPct) / 100;
    const d = num(r["Elective_Deferral_$"]);
    return d > cap ? { ...r, "Elective_Deferral_$": cap } : r;
  });
}

/** Auto-enroll non-contributing eligible NHCEs at `pct` of pay, assuming `optOut` share opt out. */
export function autoEnroll(census: CensusRow[], pct: number, optOut = 0.1): CensusRow[] {
  let i = 0;
  return census.map((r) => {
    if (yes(r.HCE) || !yes(r.Eligible) || num(r["Elective_Deferral_$"]) > 0) return r;
    i++;
    if (i % Math.round(1 / Math.max(optOut, 0.01)) === 0 && optOut > 0) return r;
    return { ...r, "Elective_Deferral_$": (num(r.Plan_Comp_401a17) * pct) / 100 };
  });
}

/** Keep only the columns the retirement what-if needs, so the browser gets a small payload. */
export const WHATIF_COLS = ["HCE", "Eligible", "Plan_Comp_401a17", "Elective_Deferral_$", "Employer_Match_$", "After_Tax_$", "Excludable_410b"];
export const trim = (c: CensusRow[]) => c.map((r) => Object.fromEntries(WHATIF_COLS.map((k) => [k, r[k] ?? null])));
