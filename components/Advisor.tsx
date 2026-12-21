"use client";
import { useState } from "react";
import type { Advice } from "@/lib/advisor";
import { money } from "./ui";
import { Markdown } from "./Markdown";

/** On-demand advisor: engine-priced fixes first, then an optional AI memo that explains them. */
export function Advisor({ planId, advice }: { planId: string; advice: Advice[] }) {
  const [open, setOpen] = useState(false);
  const [memo, setMemo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const maxCost = Math.max(1, ...advice.flatMap((a) => a.fixes.map((f) => f.cost ?? 0)));

  async function write() {
    setBusy(true);
    try {
      const res = await fetch("/api/advisor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ planId }) });
      const j = await res.json();
      setMemo(j.text ?? j.error ?? "No memo returned.");
    } catch {
      setMemo("The memo service could not be reached. The fixes above are still accurate.");
    } finally {
      setBusy(false);
    }
  }

  if (!advice.length)
    return <div className="card" style={{ marginBottom: 16, color: "var(--good-ink)", fontSize: 14 }}>Every test passes or is exempt, so there is nothing for the advisor to fix.</div>;

  return (
    <section className="card" style={{ borderColor: open ? "var(--brand-m)" : undefined, marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div>
          <h2 className="h" style={{ fontSize: 17 }}>Advisor: how this plan can pass</h2>
          <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 2 }}>{advice.length} test{advice.length > 1 ? "s" : ""} need attention. Fixes are priced by the engine from the census.</div>
        </div>
        <button type="button" className="btn noprint" onClick={() => setOpen(!open)}>{open ? "Hide advisor" : "Ask the advisor"}</button>
      </div>
      {open && (
        <div style={{ marginTop: 16 }}>
          {advice.map((a) => (
            <div key={a.testId} style={{ marginBottom: 18 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
                <span className={`pill s-${a.status}`}>{a.status === "fail" ? "Fail" : a.status === "review" ? "Review" : "Flag"}</span>
                <b style={{ fontSize: 14 }}>{a.testName}</b>
              </div>
              <p style={{ fontSize: 13, color: "#475569", margin: "0 0 8px" }}>{a.summary}</p>
              {a.fixes.length > 0 && (
                <div style={{ overflowX: "auto" }}>
                  <table className="t">
                    <thead><tr><th scope="col" style={{ width: "28%" }}>Option</th><th scope="col" style={{ width: "22%" }}>Estimated cost</th><th scope="col" style={{ width: "18%" }}>Who is affected</th><th scope="col">Result</th></tr></thead>
                    <tbody>
                      {a.fixes.map((f) => (
                        <tr key={f.title}>
                          <td><b>{f.title}</b><div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4, whiteSpace: "normal", maxWidth: 360 }}>{f.detail}</div></td>
                          <td>
                            {f.cost != null ? (
                              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                <div style={{ width: 100, height: 8, background: "var(--brand-l)", borderRadius: 3 }}><div style={{ width: `${(f.cost / maxCost) * 100}%`, height: 8, background: "var(--brand)", borderRadius: 3 }} /></div>
                                <span className="num">{money(f.cost)}</span>
                              </div>
                            ) : <span style={{ color: "var(--muted)" }}>Design change</span>}
                          </td>
                          <td>{f.affects}</td>
                          <td><span className="pill s-pass">{f.outcome}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
          <div style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
            {memo ? <div className="prose"><Markdown text={memo} /></div> : (
              <button type="button" className="btn2 noprint" onClick={write} disabled={busy}>{busy ? "Writing the memo…" : "Write an advisor memo with AI"}</button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
