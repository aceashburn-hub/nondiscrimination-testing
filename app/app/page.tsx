import { sessionId } from "@/lib/session";
import { runAll } from "@/lib/data";
import { filterOf, overview } from "@/lib/view";
import { Donut, MarginChart, Spark } from "@/components/charts";
import { PlansTable } from "@/components/PlansTable";
import { verdictText } from "@/components/ui";

export default async function Overview({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const { plans, runs } = await runAll(await sessionId());
  const o = overview(plans, runs, filterOf(type));
  const color: Record<string, string> = { na: "#94A3B8", pass: "#10B981", fail: "#F43F5E", review: "#F59E0B" };
  const rows = o.runs.map((r, i) => ({
    id: r.planId, name: r.planName, kind: r.kind, design: o.plans[i].design, fails: r.counts.fail, flags: r.counts.flag + r.counts.review,
    test: r.tightest?.name ?? "", margin: r.tightest?.margin ?? null, verdict: r.verdict, verdictText: verdictText(r),
  }));
  return (
    <>
      <div className="grid4" style={{ marginBottom: 16 }}>
        {o.kpis.map((k) => (
          <div key={k.label} className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 13, color: "var(--muted)", fontWeight: 500 }}>{k.label}</span>
              <span className={`pill s-${k.tone}`}>{k.badge}</span>
            </div>
            <div className="num" style={{ fontSize: 32, fontWeight: 700, margin: "10px 0 12px" }}>{k.value}</div>
            <Spark values={k.spark} color={color[k.tone]} />
          </div>
        ))}
      </div>
      <div className="grid21" style={{ marginBottom: 16 }}>
        <div className="card">
          <h2 className="h">Margin to limit by plan</h2>
          <p className="sub">Tightest percentage test per plan, in points. Left of zero fails; count-based failures show in the table.</p>
          <MarginChart rows={o.margins} />
          <div style={{ fontSize: 12, color: "#475569", marginTop: 8 }}>
            <span className="lg" style={{ background: "#F43F5E" }} />Fails<span className="lg" style={{ background: "#10B981", marginLeft: 14 }} />Passes
          </div>
        </div>
        <div className="card">
          <h2 className="h">Plan verdicts</h2>
          <p className="sub">Overall result per plan</p>
          <Donut label="plans" total={o.runs.length} parts={[
            { label: "Pass", n: o.verdicts.pass, color: "#10B981" },
            { label: "Borderline", n: o.verdicts.borderline, color: "#F59E0B" },
            { label: "Fail", n: o.verdicts.fail, color: "#F43F5E" },
          ]} />
        </div>
      </div>
      <PlansTable rows={rows} />
    </>
  );
}
