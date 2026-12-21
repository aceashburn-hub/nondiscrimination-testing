"use client";
import Link from "next/link";
import { useState } from "react";
import { runPlan } from "@/engine/run";
import { parseCsv, REQUIRED } from "@/lib/csv";
import type { Plan, PlanRun } from "@/engine/types";
import { StatusPill, fmt, signed, verdictText } from "./ui";

const FLAGS = { retirement: [["safeHarbor", "Safe harbor"], ["matchExempt", "Match is safe harbor"], ["crossTested", "Cross-tested profit sharing"]], health: [["selfInsured", "Self-insured (105(h) applies)"]] } as const;

/** Upload a census, run every test in the browser, and optionally save the plan. */
export function AddPlan({ canSave }: { canSave: boolean }) {
  const [kind, setKind] = useState<Plan["kind"]>("retirement");
  const [name, setName] = useState("");
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [plan, setPlan] = useState<Plan | null>(null);
  const [run, setRun] = useState<PlanRun | null>(null);
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState("");

  async function onFile(f: File | undefined) {
    setErr(""); setRun(null); setSaved("");
    if (!f) return;
    if (f.size > 5_000_000) return setErr("Please keep the file under 5 MB.");
    const census = parseCsv(await f.text());
    const missing = REQUIRED[kind].filter((c) => !(census[0] && c in census[0]));
    if (!census.length) return setErr("The file has no rows.");
    if (missing.length) return setErr(`Missing columns: ${missing.join(", ")}. Start from the template.`);
    const p: Plan = {
      id: `U${Date.now().toString(36).toUpperCase()}`, name: name.trim() || f.name.replace(/\.csv$/i, ""), kind, planYear: 2026,
      type: kind === "retirement" ? "Uploaded 401(k)" : "Uploaded health plan", design: "Uploaded census", provisions: [], designReview: [],
      census, source: "user", ...flags,
    };
    setPlan(p);
    setRun(runPlan(p));
  }

  async function save() {
    if (!plan) return;
    const r = await fetch("/api/plans", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(plan) });
    const j = await r.json();
    setSaved(r.ok ? `Saved. It now appears on the Overview as ${plan.id}.` : j.error);
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", gap: 16, alignItems: "start" }}>
      <section className="card">
        <h2 className="h">1. Describe the plan</h2>
        <p className="sub">Then upload a census CSV with one row per employee.</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
          <label>Plan name<input className="in" style={{ width: "100%", marginTop: 4 }} value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme 401(k) Plan" /></label>
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: "flex", gap: 16 }}>
            <legend style={{ marginBottom: 6 }}>Plan type</legend>
            {(["retirement", "health"] as const).map((k) => (
              <label key={k} style={{ display: "flex", gap: 6, alignItems: "center", textTransform: "capitalize" }}>
                <input type="radio" name="kind" checked={kind === k} onChange={() => { setKind(k); setFlags({}); setRun(null); }} style={{ accentColor: "#4F46E5" }} />{k}
              </label>
            ))}
          </fieldset>
          {FLAGS[kind].map(([k, l]) => (
            <label key={k} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input type="checkbox" checked={!!flags[k]} onChange={(e) => setFlags({ ...flags, [k]: e.target.checked })} style={{ accentColor: "#4F46E5" }} />{l}
            </label>
          ))}
          <label style={{ border: "1px dashed #CBD5E1", borderRadius: 8, padding: 18, textAlign: "center", cursor: "pointer", background: "var(--canvas)" }}>
            <b>Choose a census CSV</b><div style={{ color: "var(--muted)", marginTop: 4 }}>Tests run in your browser. Nothing is uploaded until you save.</div>
            <input type="file" accept=".csv,text/csv" className="sr" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          <div>Templates: <a href="/census-template-retirement.csv" download>retirement CSV</a> · <a href="/census-template-health.csv" download>health CSV</a></div>
          {err && <div role="alert" style={{ color: "var(--bad-ink)", background: "var(--bad-bg)", borderRadius: 8, padding: "8px 12px" }}>{err}</div>}
        </div>
      </section>

      <section className="card">
        <h2 className="h">2. Results</h2>
        {!run ? <p className="sub">Upload a census to see every applicable test.</p> : (
          <>
            <p className="sub" style={{ display: "flex", gap: 8, alignItems: "center" }}><StatusPill status={run.verdict}>{verdictText(run)}</StatusPill>{plan!.census.length} employees</p>
            <table className="t">
              <thead><tr><th scope="col">Test</th><th scope="col">Result</th><th scope="col">Value</th><th scope="col">Margin</th></tr></thead>
              <tbody>
                {run.results.map((r) => (
                  <tr key={r.testId} title={r.summary}><td>{r.name}</td><td><StatusPill status={r.status} /></td><td className="num">{fmt(r.metric, r.unit)}</td><td className="num">{signed(r.margin)}</td></tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 14, flexWrap: "wrap" }}>
              {canSave ? <button type="button" className="btn" onClick={save}>Save to my workspace</button>
                : <span style={{ fontSize: 13, color: "var(--muted)" }}>Saving needs the database, which is not connected on this deployment.</span>}
              {saved && <span style={{ fontSize: 13 }}>{saved} <Link href="/app">Open Overview</Link></span>}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
