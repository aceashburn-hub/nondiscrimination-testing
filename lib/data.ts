import "server-only";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { runPlan } from "@/engine/run";
import type { Plan, PlanRun } from "@/engine/types";

// Plans come from Supabase when it is configured, and otherwise from the
// sample JSON bundled in data/plans, so the site works with or without a database.

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
let client: SupabaseClient | null = null;
export const db = () => (url && key ? (client ??= createClient(url, key, { auth: { persistSession: false } })) : null);

const DIR = join(process.cwd(), "data", "plans");
let cache: Plan[] | null = null;

// Retirement plans first, then health, each by id.
const byKind = (a: Plan, b: Plan) => (a.kind === b.kind ? a.id.localeCompare(b.id) : a.kind === "retirement" ? -1 : 1);

async function samplePlans(): Promise<Plan[]> {
  if (cache) return cache;
  const files = (await readdir(DIR)).filter((f) => f.endsWith(".json")).sort();
  cache = (await Promise.all(files.map(async (f) => JSON.parse(await readFile(join(DIR, f), "utf8")) as Plan))).sort(byKind);
  return cache;
}

type PlanRowDb = {
  id: string; name: string; kind: Plan["kind"]; plan_year: number; employer: string | null; type: string; design: string;
  flags: Partial<Plan>; provisions: Plan["provisions"]; design_review: Plan["designReview"]; source: Plan["source"];
  census: { row: Plan["census"][number] }[];
};

const fromDb = (r: PlanRowDb): Plan => ({
  id: r.id, name: r.name, kind: r.kind, planYear: r.plan_year, employer: r.employer ?? undefined, type: r.type, design: r.design,
  ...r.flags, provisions: r.provisions, designReview: r.design_review, source: r.source, census: r.census.map((c) => c.row),
});

export async function listPlans(sessionId?: string): Promise<Plan[]> {
  const s = db();
  if (!s) return samplePlans();
  let q = s.from("plans").select("*, census(row)").order("id");
  q = sessionId ? q.or(`source.eq.sample,session_id.eq.${sessionId}`) : q.eq("source", "sample");
  const { data, error } = await q;
  if (error || !data?.length) return samplePlans();
  return (data as PlanRowDb[]).map(fromDb).sort(byKind);
}

export async function getPlan(id: string, sessionId?: string): Promise<Plan | undefined> {
  return (await listPlans(sessionId)).find((p) => p.id === id);
}

export async function runAll(sessionId?: string): Promise<{ plans: Plan[]; runs: PlanRun[] }> {
  const plans = await listPlans(sessionId);
  return { plans, runs: plans.map((p) => runPlan(p)) };
}

export async function savePlan(plan: Plan, sessionId: string) {
  const s = db();
  if (!s) throw new Error("Saving plans needs Supabase. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  const { census, provisions, designReview, safeHarbor, matchExempt, crossTested, selfInsured, ...rest } = plan;
  const { error } = await s.from("plans").upsert({
    id: rest.id, name: rest.name, kind: rest.kind, plan_year: rest.planYear, employer: rest.employer, type: rest.type, design: rest.design,
    flags: { safeHarbor, matchExempt, crossTested, selfInsured }, provisions, design_review: designReview, source: "user", session_id: sessionId,
  });
  if (error) throw error;
  const rows = census.map((row) => ({ plan_id: plan.id, employee_id: String(row.Employee_ID), row }));
  for (let i = 0; i < rows.length; i += 500) {
    const { error: e } = await s.from("census").upsert(rows.slice(i, i + 500));
    if (e) throw e;
  }
}
