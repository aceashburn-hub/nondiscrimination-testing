import Link from "next/link";
import { Logo } from "@/components/Logo";
import { HeroPreview, WhatIfTeaser } from "@/components/HeroPreview";
import { runAll } from "@/lib/data";
import { capHceDeferrals } from "@/lib/whatif";
import { runPlan } from "@/engine/run";
import { REGISTRY } from "@/engine/registry";
import { money } from "@/components/ui";
import { adpFixes } from "@/lib/advisor";

export const dynamic = "force-static";

const SOURCES = ["CSV", "Excel", "Payroll export", "HRIS export", "Recordkeeper file", "Postgres"];
const TRUST = [
  ["Privacy by design", "Employees are tracked by ID only. No names or SSNs are needed."],
  ["Encrypted in transit and at rest", "TLS everywhere, encrypted database storage."],
  ["Row-level security", "Each workspace sees only its own plans."],
  ["No census sent to AI", "The advisor sees computed results only."],
];

export default async function Landing() {
  const { plans, runs } = await runAll();
  const preview = runs.map((r, i) => ({ id: r.planId, name: plans[i].name.replace(/ (401\(k\) )?Plan$/, ""), kind: r.kind, verdict: r.verdict, margin: r.tightest?.margin ?? null }));

  // Bento examples come from the real results, so they stay correct when the data changes.
  const adp = runs.flatMap((r, i) => r.results.filter((x) => x.testId === "adp").map((x) => ({ x, plan: plans[i] })));
  const failing = adp.find((a) => a.x.status === "fail");
  const exempt = adp.filter((a) => a.x.status === "exempt").length;
  const passing = adp.filter((a) => a.x.status === "pass");
  const curve: [number, number][] = failing
    ? [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15].map((c) => [c, runPlan(failing.plan, capHceDeferrals(failing.plan.census, c)).results.find((r) => r.testId === "adp")!.metric!])
    : [];
  const fixes = failing ? adpFixes(failing.plan).slice(0, 3) : [];
  const tags = [...new Set(REGISTRY.map((t) => t.citation.replace(/^IRC /, "")))].slice(0, 10);

  return (
    <div>
      <header style={{ position: "sticky", top: 0, zIndex: 10, background: "rgba(15,23,42,.92)", backdropFilter: "blur(8px)", borderBottom: "1px solid #1E293B" }}>
        <nav aria-label="Main" style={{ maxWidth: 1200, margin: "0 auto", display: "flex", alignItems: "center", gap: 28, padding: "14px 24px" }}>
          <Logo dark />
          <div style={{ display: "flex", gap: 22, flex: 1, fontSize: 14 }}>
            {[["Features", "#features"], ["Data sources", "#sources"], ["Security", "#trust"], ["Test library", "/app/tests"]].map(([l, h]) => (
              <a key={l} href={h} style={{ color: "#CBD5E1" }}>{l}</a>
            ))}
          </div>
          <Link href="/app" className="btn">Launch</Link>
        </nav>
      </header>

      <section style={{ background: "radial-gradient(1200px 500px at 80% -10%, #312E81 0%, #0F172A 55%)", color: "#fff" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "72px 24px 80px", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(380px,1fr))", gap: 48, alignItems: "center" }}>
          <div>
            <div className="eyebrow" style={{ color: "#A5B4FC" }}>Nondiscrimination testing for benefit plans</div>
            <h1 style={{ fontSize: 52, lineHeight: 1.05, letterSpacing: "-0.035em", margin: "16px 0 20px", fontWeight: 800 }}>
              Know which plans fail, by how much, and the cheapest fix.
            </h1>
            <p style={{ fontSize: 18, lineHeight: 1.6, color: "#CBD5E1", margin: "0 0 28px", maxWidth: 540 }}>
              ParityIQ runs {REGISTRY.length} IRS and fairness tests across 401(k) and health plans, prices every corrective option, and answers questions in plain English.
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link href="/app" className="btn" style={{ padding: "12px 20px", fontSize: 15 }}>Launch ParityIQ →</Link>
              <a href="#features" className="btn2" style={{ padding: "12px 20px", fontSize: 15, background: "transparent", color: "#fff", borderColor: "#334155" }}>How it works</a>
            </div>
            <p style={{ fontSize: 13, color: "#94A3B8", marginTop: 16 }}>No sign-up needed. {plans.length} plans loaded and ready to test.</p>
          </div>
          <HeroPreview plans={preview} tests={REGISTRY.length} />
        </div>
      </section>

      <section id="sources" style={{ borderBottom: "1px solid #E2E8F0", background: "#fff" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "22px 24px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px 28px" }}>
          <span style={{ fontSize: 13, color: "#64748B", fontWeight: 600 }}>Bring your census from</span>
          {SOURCES.map((s) => <span key={s} style={{ fontSize: 14, fontWeight: 600, color: "#475569" }}>{s}</span>)}
        </div>
      </section>

      <section id="features" style={{ maxWidth: 1200, margin: "0 auto", padding: "72px 24px" }}>
        <div className="eyebrow">Features</div>
        <h2 style={{ fontSize: 34, letterSpacing: "-0.03em", margin: "10px 0 8px" }}>From census file to a priced action plan</h2>
        <p style={{ color: "#64748B", fontSize: 16, margin: "0 0 32px" }}>The same engine powers this page and the app, so every number here is computed, not typed in.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", gap: 16 }}>
          <div className="card" style={{ gridRow: "span 2", display: "flex", flexDirection: "column" }}>
            <h3 className="h">Ask in plain English</h3><p className="sub">Answers come from stored test results, with the numbers shown.</p>
            <div style={{ alignSelf: "flex-end", background: "#4F46E5", color: "#fff", borderRadius: "12px 12px 2px 12px", padding: "10px 14px", fontSize: 14, maxWidth: "85%" }}>Which retirement plans fail ADP, and why?</div>
            {failing && (
              <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "12px 12px 12px 2px", padding: "12px 14px", fontSize: 14, lineHeight: 1.6, marginTop: 12, color: "#334155" }}>
                {failing.plan.name} fails ADP. Its HCEs defer <b className="num">{failing.x.metric!.toFixed(2)}%</b> of pay against <b className="num">{failing.x.comparison!.toFixed(2)}%</b> for NHCEs, so the limit is <b className="num">{failing.x.limit!.toFixed(2)}%</b>.
                {exempt ? ` ${exempt} safe harbor plan${exempt > 1 ? "s are" : " is"} exempt` : ""}
                {passing.length ? `, and ${passing.length} pass${passing.length > 1 ? "" : "es"} with the tightest margin at ${Math.min(...passing.map((p) => p.x.margin!)).toFixed(2)} points.` : "."}
              </div>
            )}
            <Link href="/app/ask" style={{ marginTop: "auto", paddingTop: 16, fontSize: 13, fontWeight: 600 }}>Ask your own question →</Link>
          </div>
          {curve.length > 0 && (
            <div className="card">
              <h3 className="h">What-if builder</h3><p className="sub">Change a plan rule and watch the test recalculate.</p>
              <WhatIfTeaser curve={curve} limit={failing!.x.limit!} />
            </div>
          )}
          <div className="card">
            <h3 className="h">Advisor alerts</h3><p className="sub">Failing plans get ranked fixes with a cost.</p>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600, marginBottom: 8 }}><span>ADP test failed</span><span className="pill s-fail">Fail</span></div>
            {fixes.map((f) => (
              <div key={f.title} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "7px 0", borderTop: "1px solid #F1F5F9" }}>
                <span>{f.title}</span><b className="num">{f.cost != null ? money(f.cost) : "–"}</b>
              </div>
            ))}
          </div>
          <div className="card" style={{ gridColumn: "1 / -1" }}>
            <h3 className="h">{REGISTRY.length} tests, every one explained</h3><p className="sub">Each test shows its legal basis, formula and pass rule.</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {tags.map((t) => <span key={t} className="pill" style={{ background: "#EEF2FF", color: "#3730A3", fontSize: 13, padding: "5px 10px" }}>{t}</span>)}
              <Link href="/app/tests" className="pill" style={{ fontSize: 13, padding: "5px 10px" }}>See all →</Link>
            </div>
          </div>
        </div>
      </section>

      <section id="trust" style={{ background: "#fff", borderTop: "1px solid #E2E8F0" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "64px 24px" }}>
          <div className="eyebrow">Trust</div>
          <h2 style={{ fontSize: 30, letterSpacing: "-0.03em", margin: "10px 0 28px" }}>Built to handle sensitive census data</h2>
          <div className="grid4">
            {TRUST.map(([t, d]) => (
              <div key={t} style={{ borderLeft: "3px solid #4F46E5", paddingLeft: 14 }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{t}</div><div style={{ color: "#64748B", fontSize: 14, marginTop: 4 }}>{d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer style={{ background: "#0F172A", color: "#94A3B8" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "28px 24px", display: "flex", flexWrap: "wrap", gap: 20, alignItems: "center", justifyContent: "space-between", fontSize: 13 }}>
          <Logo dark />
          <span>For informational purposes. Not legal or tax advice.</span>
        </div>
      </footer>
    </div>
  );
}
