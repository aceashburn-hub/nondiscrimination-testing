import { sessionId } from "@/lib/session";
import Link from "next/link";
import { runAll } from "@/lib/data";
import { REGISTRY } from "@/engine/registry";
import { filterOf } from "@/lib/view";
import { StatusPill, fmt, verdictText } from "@/components/ui";

const SHORT: Record<string, string> = { pass: "Pass", fail: "Fail", review: "Review", flag: "Flag", exempt: "Exempt", na: "N/A" };

export default async function Compare({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const f = filterOf((await searchParams).type);
  const { plans, runs } = await runAll(await sessionId());
  const idx = plans.map((_, i) => i).filter((i) => f === "all" || plans[i].kind === f);
  const tests = REGISTRY.filter((t) => idx.some((i) => runs[i].results.some((r) => r.testId === t.id)));
  return (
    <>
      <p style={{ fontSize: 14, color: "#475569", margin: "0 0 16px" }}>Every plan against every test. Hover a cell for the value and limit; click a plan for its full report.</p>
      <div className="card" style={{ padding: 0 }}>
        <div style={{ overflow: "auto", maxHeight: "75vh" }}>
          <table className="t t-tight">
            <thead>
              <tr>
                <th scope="col" style={{ position: "sticky", left: 0, zIndex: 2 }}>Test</th>
                {idx.map((i) => <th key={plans[i].id} scope="col"><Link href={`/app/plans/${plans[i].id}`}>{plans[i].id}</Link></th>)}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row" style={{ position: "sticky", left: 0, background: "#fff", fontWeight: 600 }}>Verdict</th>
                {idx.map((i) => <td key={i}><StatusPill status={runs[i].verdict}>{verdictText(runs[i]).split(",")[0]}</StatusPill></td>)}
              </tr>
              {tests.map((t) => (
                <tr key={t.id}>
                  <th scope="row" style={{ position: "sticky", left: 0, background: "#fff", fontWeight: 500, whiteSpace: "nowrap" }}>
                    <Link href={`/app/tests#${t.id}`} style={{ color: "var(--ink)" }}>{t.shortName}</Link>
                    <div style={{ fontSize: 11, color: "var(--muted)" }}>{t.citation}</div>
                  </th>
                  {idx.map((i) => {
                    const r = runs[i].results.find((x) => x.testId === t.id);
                    return (
                      <td key={i} title={r ? `${r.name}: ${fmt(r.metric, r.unit)} vs ${fmt(r.limit, r.unit)}. ${r.summary}` : "Does not apply"}>
                        {r ? <StatusPill status={r.status}>{SHORT[r.status]}</StatusPill> : <span style={{ color: "#CBD5E1" }}>·</span>}
                        {r?.margin != null && r.unit === "%" && (r.status === "pass" || r.status === "fail" || r.status === "review") && <div className="num" style={{ fontSize: 11, color: r.margin < 0 ? "var(--bad-ink)" : "var(--muted)", marginTop: 3 }}>{r.margin > 0 ? "+" : ""}{r.margin.toFixed(2)}</div>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 12, color: "#475569", marginTop: 12 }}>
        {plans.filter((_, i) => idx.includes(i)).map((p) => <span key={p.id}><b>{p.id}</b> {p.name}</span>)}
      </div>
    </>
  );
}
