import { sessionId } from "@/lib/session";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPlan } from "@/lib/data";
import { runPlan } from "@/engine/run";
import { yes } from "@/engine/util";
import { advise } from "@/lib/advisor";
import { trim } from "@/lib/whatif";
import { Advisor } from "@/components/Advisor";
import { WhatIf } from "@/components/WhatIf";
import { PairBars } from "@/components/charts";
import { DOCS, DocLink } from "@/components/DocLinks";
import { StatusPill, fmt, signed, verdictText } from "@/components/ui";
import type { ImpactRow } from "@/engine/util";

type Item = { feature: string; authority: string; observation: string; finding: string };

export default async function PlanReport({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const plan = await getPlan(id, await sessionId());
  if (!plan) notFound();
  const run = runPlan(plan);
  const advice = advise(plan, run);
  const c = plan.census;
  const hce = c.filter((r) => yes(r.HCE)).length;
  const elig = c.filter((r) => yes(r.Eligible)).length;
  const pct = run.results.filter((r) => (r.testId === "adp" || r.testId === "acp") && r.metric != null);
  const impact = run.results.filter((r) => r.testId.startsWith("fourfifths") && (r.details?.groups as ImpactRow[] | undefined)?.length);
  const design = run.results.find((r) => r.testId === "design-review")?.details?.items as Item[] | undefined;
  const { census: _omit, ...meta } = plan;

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, alignItems: "flex-end", marginBottom: 16 }}>
        <div>
          <div className="eyebrow">{plan.kind} · {plan.id} · {plan.type}</div>
          <h2 style={{ fontSize: 26, letterSpacing: "-0.02em", margin: "6px 0" }}>{plan.name}</h2>
          <div style={{ fontSize: 13, color: "#475569", display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <StatusPill status={run.verdict}>{verdictText(run)}</StatusPill>
            <span><span className="num">{c.length}</span> employees · <span className="num">{hce}</span> HCEs · <span className="num">{elig}</span> eligible</span>
            {plan.employer && <span>· {plan.employer}</span>}
          </div>
        </div>
        <Link href="/app" className="btn2 noprint">← All plans</Link>
      </div>

      <Advisor planId={plan.id} advice={advice} />

      {plan.kind === "retirement" && <WhatIf plan={meta} census={trim(c)} />}

      <div className={pct.length ? "grid21" : undefined} style={{ marginBottom: 16 }}>
        <section className="card" style={{ padding: 0 }}>
          <div style={{ padding: "16px 20px" }}><h2 className="h">Test results</h2><div style={{ fontSize: 13, color: "var(--muted)", marginTop: 2 }}>Each test with its legal basis, value and limit</div></div>
          <div style={{ overflowX: "auto", borderTop: "1px solid var(--line)" }}>
            <table className="t">
              <thead><tr><th scope="col">Test</th><th scope="col">Result</th><th scope="col">Value</th><th scope="col">Limit</th><th scope="col">Margin</th><th scope="col">What it means</th></tr></thead>
              <tbody>
                {run.results.map((r) => (
                  <tr key={r.testId} style={{ opacity: r.countsTowardVerdict ? 1 : 0.75 }}>
                    <td style={{ whiteSpace: "nowrap" }}><Link href={`/app/tests#${r.testId}`} style={{ fontWeight: 600 }}>{r.name}</Link><div style={{ fontSize: 12, color: "var(--muted)" }}>{r.citation}{r.countsTowardVerdict ? "" : " · alternative test"}</div></td>
                    <td><StatusPill status={r.status} /></td>
                    <td className="num">{fmt(r.metric, r.unit)}</td>
                    <td className="num">{fmt(r.limit, r.unit)}</td>
                    <td className="num" style={{ color: r.margin == null ? undefined : r.margin < 0 ? "var(--bad-ink)" : "var(--good-ink)" }}>{r.status === "exempt" || r.status === "na" ? "–" : signed(r.margin)}</td>
                    <td style={{ color: "#475569", minWidth: 280 }}>{r.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        {pct.length > 0 && (
          <section className="card">
            <h2 className="h">HCE vs NHCE contribution rates</h2>
            <p className="sub">Average percent of pay. The limit is what HCEs may average.</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              {pct.map((r) => (
                <div key={r.testId}>
                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{r.name} <StatusPill status={r.status} /></div>
                  <PairBars items={[
                    { label: "HCE average", value: r.metric!, color: r.status === "fail" ? "#F43F5E" : "#4F46E5" },
                    { label: "Limit", value: r.limit!, color: "#94A3B8" },
                    { label: "NHCE average", value: r.comparison!, color: "#10B981" },
                  ]} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {impact.map((r) => (
        <section key={r.testId} className="card" style={{ marginBottom: 16 }}>
          <h2 className="h">{r.name}</h2>
          <p className="sub">Each group's rate against the highest group's rate. Below 0.80 is flagged for review; groups under 15 people are skipped.</p>
          <div style={{ overflowX: "auto" }}>
            <table className="t">
              <thead><tr><th scope="col">Protected class</th><th scope="col">Group</th><th scope="col">People</th><th scope="col">Rate</th><th scope="col">Impact ratio</th><th scope="col">Screen</th></tr></thead>
              <tbody>
                {(r.details!.groups as ImpactRow[]).map((g) => (
                  <tr key={g.protectedClass + g.group}>
                    <td>{g.protectedClass}</td><td>{g.group}</td><td className="num">{g.n}</td>
                    <td className="num">{(g.rate * 100).toFixed(1)}%</td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 90, height: 8, background: "#F1F5F9", borderRadius: 3, position: "relative" }}>
                          <div style={{ width: `${Math.min(100, g.impactRatio * 100)}%`, height: 8, borderRadius: 3, background: g.flagged ? "#F59E0B" : "#10B981" }} />
                          <div style={{ position: "absolute", left: "80%", top: -2, width: 1, height: 12, background: "#475569" }} />
                        </div>
                        <span className="num">{g.impactRatio.toFixed(2)}</span>
                      </div>
                    </td>
                    <td>{g.flagged ? <StatusPill status="flag" /> : <StatusPill status="pass">OK</StatusPill>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      {design?.length ? (
        <section className="card" style={{ marginBottom: 16 }}>
          <h2 className="h">Plan design review</h2>
          <p className="sub">Plan terms read against ACA 1557, the ADA, the ADEA, MHPAEA and GINA</p>
          <div style={{ overflowX: "auto" }}>
            <table className="t">
              <thead><tr><th scope="col">Plan term</th><th scope="col">Authority</th><th scope="col">Observation</th><th scope="col">Finding</th></tr></thead>
              <tbody>
                {design.map((d) => (
                  <tr key={d.feature}>
                    <td style={{ fontWeight: 600 }}>{d.feature}</td><td>{d.authority}</td><td style={{ color: "#475569" }}>{d.observation}</td>
                    <td><StatusPill status={d.finding.startsWith("FLAG") ? "flag" : d.finding.startsWith("REVIEW") ? "review" : "pass"}>{d.finding.split(/[ :–-]/)[0]}</StatusPill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {DOCS.plans[plan.id] && (
        <section className="card" style={{ marginBottom: 16 }}>
          <h2 className="h">Plan documents</h2>
          <p className="sub">The source files for this plan</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 10 }}>
            {DOCS.plans[plan.id].map((d) => <DocLink key={d.file} d={d} />)}
          </div>
        </section>
      )}

      <section className="card">
        <h2 className="h">Plan provisions</h2>
        <p className="sub">The design the tests were run against</p>
        <table className="t">
          <tbody>
            {plan.provisions.map((p, i) => (
              <tr key={i}><td style={{ width: "22%", fontWeight: 600 }}>{p.Section}</td><td style={{ width: "22%" }}>{p.Provision}</td><td style={{ color: "#475569" }}>{p.Description}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
