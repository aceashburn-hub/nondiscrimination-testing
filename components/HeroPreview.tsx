"use client";
import Link from "next/link";
import { useState } from "react";

type P = { id: string; name: string; kind: "retirement" | "health"; verdict: "pass" | "fail" | "borderline"; margin: number | null };
const SEG = [["all", "All"], ["retirement", "Retirement"], ["health", "Health"]] as const;

/** The landing page's live preview: the same numbers the app shows, filtered by plan type. */
export function HeroPreview({ plans, tests }: { plans: P[]; tests: number }) {
  const [f, setF] = useState<(typeof SEG)[number][0]>("all");
  const rows = plans.filter((p) => f === "all" || p.kind === f);
  const fail = rows.filter((p) => p.verdict === "fail").length;
  const bars = rows.filter((p) => p.margin != null);
  const max = Math.max(1, ...bars.map((b) => Math.abs(b.margin!)));
  const kpis = [
    { k: "Plans", v: rows.length, c: "#fff" },
    { k: "Failing", v: fail, c: "#FDA4AF" },
    { k: "Passing", v: rows.filter((p) => p.verdict === "pass").length, c: "#6EE7B7" },
  ];
  return (
    <div style={{ background: "#fff", color: "#0F172A", borderRadius: 12, border: "1px solid #334155", padding: 20, boxShadow: "0 24px 60px -30px rgba(79,70,229,.6)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div style={{ fontSize: 13, color: "#64748B" }}>Demo workspace · <span className="num">2026</span></div>
        <div role="group" aria-label="Plan type" style={{ display: "flex", border: "1px solid #E2E8F0", borderRadius: 8, padding: 2, background: "#F8FAFC" }}>
          {SEG.map(([v, l]) => (
            <button key={v} type="button" aria-pressed={f === v} onClick={() => setF(v)}
              style={{ border: 0, borderRadius: 6, padding: "5px 10px", fontSize: 12, fontWeight: 600, cursor: "pointer", background: f === v ? "#4F46E5" : "transparent", color: f === v ? "#fff" : "#475569" }}>{l}</button>
          ))}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, margin: "16px 0" }}>
        {kpis.map((k) => (
          <Link key={k.k} href={`/app${f === "all" ? "" : `?type=${f}`}`} style={{ background: "#0F172A", borderRadius: 8, padding: "12px 14px", color: "#94A3B8", fontSize: 12 }}>
            {k.k}<div className="num" style={{ fontSize: 26, fontWeight: 700, color: k.c, marginTop: 4 }}>{k.v}</div>
          </Link>
        ))}
      </div>
      <div style={{ fontSize: 12, color: "#64748B", marginBottom: 8 }}>Margin to limit, tightest test per plan (points)</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {bars.map((b) => {
          const w = (Math.abs(b.margin!) / max) * 50, neg = b.margin! < 0;
          return (
            <Link key={b.id} href={`/app/plans/${b.id}`} style={{ display: "grid", gridTemplateColumns: "150px 1fr 56px", alignItems: "center", gap: 8, fontSize: 12, color: "#334155" }}>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.name}</span>
              <span style={{ position: "relative", height: 12, borderLeft: "0", background: "linear-gradient(#CBD5E1,#CBD5E1) 50% 0/1px 100% no-repeat" }}>
                <span style={{ position: "absolute", top: 1, height: 10, borderRadius: 3, background: neg ? "#F43F5E" : "#10B981", width: `${Math.max(1, w)}%`, [neg ? "right" : "left"]: "50%" }} />
              </span>
              <b className="num" style={{ textAlign: "right" }}>{`${b.margin! > 0 ? "+" : ""}${b.margin!.toFixed(2)}`}</b>
            </Link>
          );
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontSize: 12, color: "#64748B" }}>
        <span><span className="num">{tests}</span> tests per run</span><Link href="/app">Open in app →</Link>
      </div>
    </div>
  );
}

/** A small what-if slider driven by a curve the server computed with the real engine. */
export function WhatIfTeaser({ curve, limit }: { curve: [number, number][]; limit: number }) {
  const [i, setI] = useState(Math.floor(curve.length / 2));
  const [cap, avg] = curve[i];
  const ok = avg <= limit;
  return (
    <div>
      <label htmlFor="cap" style={{ fontSize: 13, color: "#334155" }}>Cap HCE deferrals at <b className="num">{cap}%</b></label>
      <input id="cap" type="range" min={0} max={curve.length - 1} value={i} onChange={(e) => setI(+e.target.value)} style={{ width: "100%", accentColor: "#4F46E5", margin: "10px 0" }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 }}>
        <span>HCE average <b className="num">{avg.toFixed(2)}%</b> vs <b className="num">{limit.toFixed(2)}%</b></span>
        <span className={`pill s-${ok ? "pass" : "fail"}`}>{ok ? "ADP passes" : "ADP fails"}</span>
      </div>
    </div>
  );
}
