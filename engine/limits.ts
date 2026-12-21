import type { IrsLimits } from "./types";

// IRS limits by plan year. Adding a year is one entry here (and one row in the
// irs_limits table when Supabase is used). 2026 values match the sample data;
// verify against the current IRS notice before any real use.
export const LIMITS: Record<number, IrsLimits> = {
  2026: {
    planYear: 2026,
    deferral402g: 24500,
    additions415c: 72000,
    comp401a17: 360000,
    hceComp: 160000,
    keyOfficerComp: 235000,
    healthFsa: 3400,
  },
};

export function limitsFor(year: number): IrsLimits {
  const l = LIMITS[year];
  if (!l) throw new Error(`No IRS limits configured for plan year ${year}`);
  return l;
}
