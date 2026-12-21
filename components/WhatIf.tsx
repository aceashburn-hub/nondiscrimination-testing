"use client";
import { useMemo, useState } from "react";
import { adp, acp } from "@/engine/tests/retirement";
import { limitsFor } from "@/engine/limits";
import { autoEnroll, capHceDeferrals } from "@/lib/whatif";
import type { CensusRow, Plan } from "@/engine/types";

/** Runs the real ADP and ACP definitions in the browser on a changed copy of the census. */
export function WhatIf({ plan, census }: { plan: Omit<Plan, "census">; census: CensusRow[] }) {
  const [cap, setCap] = useState(15);
  const [ae, setAe] = useState(0);
  const out = useMemo(() => {
    let c = census;
    if (cap < 15) c = capHceDeferrals(c, cap);
    if (ae > 0) c = autoEnroll(c, ae);
    const ctx = { plan: { ...plan, census: c }, census: c, limits: limitsFor(plan.planYear) };
    return [adp.run(ctx), acp.run(ctx)];
  }, [cap, ae, census, plan]);

  return (
    <section className="card noprint" style={{ marginBottom: 16 }}>
      <h2 className="h">What-if builder</h2>
      <p className="sub">Move a lever and the ADP and ACP tests re-run on a copy of the census.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 20 }}>
        <div>
          <label htmlFor="cap" style={{ fontSize: 13 }}>Cap HCE deferrals at <b className="num">{cap < 15 ? `${cap}%` : "no cap"}</b></label>
          <input id="cap" type="range" min={1} max={15} value={cap} onChange={(e) => setCap(+e.target.value)} style={{ width: "100%", accentColor: "#4F46E5" }} />
          <label htmlFor="ae" style={{ fontSize: 13 }}>Auto-enroll non-savers at <b className="num">{ae ? `${ae}%` : "off"}</b></label>
          <input id="ae" type="range" min={0} max={6} value={ae} onChange={(e) => setAe(+e.target.value)} style={{ width: "100%", accentColor: "#4F46E5" }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {out.map((r) => (
            <div key={r.testId} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", border: "1px solid var(--line)", borderRadius: 8, padding: "10px 12px", fontSize: 13 }}>
              <span><b>{r.name}</b> · HCE <span className="num">{r.metric?.toFixed(2)}%</span> vs limit <span className="num">{r.limit?.toFixed(2)}%</span></span>
              <span className={`pill s-${r.status}`}>{r.status === "exempt" ? "Exempt" : r.status === "pass" ? "Passes" : "Fails"}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
