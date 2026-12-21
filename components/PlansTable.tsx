"use client";
import Link from "next/link";
import { useState } from "react";

export type PlanRow = {
  id: string; name: string; kind: string; design: string; fails: number; flags: number;
  test: string; margin: number | null; verdict: "pass" | "fail" | "borderline"; verdictText: string;
};

const PAGE = 6;

export function PlansTable({ rows }: { rows: PlanRow[] }) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const s = q.toLowerCase();
  const hits = rows.filter((r) => !s || [r.name, r.kind, r.design, r.test, r.id].some((x) => x.toLowerCase().includes(s)));
  const pages = Math.max(1, Math.ceil(hits.length / PAGE));
  const p = Math.min(page, pages - 1);
  const view = hits.slice(p * PAGE, p * PAGE + PAGE);
  return (
    <div className="card" style={{ padding: 0 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "16px 20px" }}>
        <div><h2 className="h">All plans</h2><div style={{ fontSize: 13, color: "var(--muted)", marginTop: 2 }}>Click a plan to open its report</div></div>
        <label htmlFor="qs" className="sr">Search plans</label>
        <input id="qs" className="in noprint" placeholder="Search plans or tests" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} style={{ width: 260 }} />
      </div>
      <div style={{ overflow: "auto", maxHeight: 440, borderTop: "1px solid var(--line)" }}>
        <table className="t">
          <thead><tr><th scope="col">Plan</th><th scope="col">Type</th><th scope="col">Design</th><th scope="col">Failed</th><th scope="col">Flags</th><th scope="col">Tightest test</th><th scope="col">Margin</th><th scope="col">Verdict</th></tr></thead>
          <tbody>
            {view.map((r) => (
              <tr key={r.id}>
                <td><Link href={`/app/plans/${r.id}`} style={{ fontWeight: 600 }}>{r.name}</Link></td>
                <td style={{ textTransform: "capitalize" }}>{r.kind}</td>
                <td style={{ color: "#475569" }}>{r.design}</td>
                <td className="num">{r.fails}</td>
                <td className="num">{r.flags}</td>
                <td>{r.test || "–"}</td>
                <td className="num" style={{ color: r.margin == null ? undefined : r.margin < 0 ? "var(--bad-ink)" : "var(--good-ink)", fontWeight: 600 }}>
                  {r.margin == null ? "–" : `${r.margin > 0 ? "+" : ""}${r.margin.toFixed(2)}`}
                </td>
                <td><span className={`pill s-${r.verdict}`}>{r.verdictText}</span></td>
              </tr>
            ))}
            {!view.length && <tr><td colSpan={8} style={{ color: "var(--muted)" }}>No plans match “{q}”.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="noprint" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", borderTop: "1px solid var(--line)", fontSize: 13, color: "var(--muted)" }}>
        <span>{hits.length ? `Showing ${p * PAGE + 1}–${p * PAGE + view.length} of ${hits.length}` : "0 plans"}</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="btn2" disabled={p === 0} onClick={() => setPage(p - 1)}>Previous</button>
          <button type="button" className="btn2" disabled={p >= pages - 1} onClick={() => setPage(p + 1)}>Next</button>
        </div>
      </div>
    </div>
  );
}
