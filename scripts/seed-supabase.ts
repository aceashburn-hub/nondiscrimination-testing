// Load the 10 sample plans into Supabase.
// Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run seed:supabase
// Run supabase/migrations/001_init.sql first (SQL editor or `supabase db push`).
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
const db = createClient(url, key, { auth: { persistSession: false } });

const dir = join(import.meta.dirname, "..", "data", "plans");
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
  const p = JSON.parse(readFileSync(join(dir, f), "utf8"));
  const { error } = await db.from("plans").upsert({
    id: p.id, name: p.name, kind: p.kind, plan_year: p.planYear, employer: p.employer, type: p.type, design: p.design,
    flags: { safeHarbor: p.safeHarbor, matchExempt: p.matchExempt, crossTested: p.crossTested, selfInsured: p.selfInsured },
    provisions: p.provisions, design_review: p.designReview, source: "sample",
  });
  if (error) throw error;
  const rows = p.census.map((row: Record<string, unknown>) => ({ plan_id: p.id, employee_id: row.Employee_ID, row }));
  const { error: e } = await db.from("census").upsert(rows);
  if (e) throw e;
  console.log(`${p.id}: ${rows.length} employees`);
}
