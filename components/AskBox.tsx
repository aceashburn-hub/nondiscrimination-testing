"use client";
import { useState } from "react";
import { Markdown } from "./Markdown";

const SUGGEST = [
  "Which plans fail, and what is the cheapest fix for each?",
  "Why does the ADP test fail, in plain English?",
  "Which health plans have fairness flags under the four-fifths screen?",
  "Rank the plans from most to least at risk.",
];

type Msg = { role: "user" | "ai"; text: string };

export function AskBox({ plans }: { plans: { id: string; name: string }[] }) {
  const [scope, setScope] = useState("");
  const [q, setQ] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    setMsgs((m) => [...m, { role: "user", text }]);
    setQ("");
    setBusy(true);
    try {
      const r = await fetch("/api/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: text, planId: scope || undefined }) });
      const j = await r.json();
      setMsgs((m) => [...m, { role: "ai", text: j.text ?? j.error ?? "No answer." }]);
    } catch {
      setMsgs((m) => [...m, { role: "ai", text: "The answer service could not be reached." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ maxWidth: 860 }}>
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
          <label htmlFor="scope" style={{ fontSize: 13, fontWeight: 600 }}>Ask about</label>
          <select id="scope" className="in" value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="">All plans</option>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.id} · {p.name}</option>)}
          </select>
          <span style={{ fontSize: 12, color: "var(--muted)" }}>Answers use computed test results only, never employee records.</span>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(q); }} style={{ display: "flex", gap: 8 }}>
          <label htmlFor="q" className="sr">Your question</label>
          <input id="q" className="in" style={{ flex: 1 }} placeholder="Ask a question about your plans" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn" disabled={busy}>{busy ? "Thinking…" : "Ask"}</button>
        </form>
        {!msgs.length && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
            {SUGGEST.map((s) => <button key={s} type="button" className="btn2" style={{ fontWeight: 500 }} onClick={() => send(s)}>{s}</button>)}
          </div>
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }} aria-live="polite">
        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} style={{ alignSelf: "flex-end", background: "var(--brand)", color: "#fff", borderRadius: "12px 12px 2px 12px", padding: "10px 14px", fontSize: 14, maxWidth: "80%" }}>{m.text}</div>
          ) : (
            <div key={i} className="card prose" style={{ borderRadius: "12px 12px 12px 2px" }}><Markdown text={m.text} /></div>
          ),
        )}
        {busy && <div className="card" style={{ color: "var(--muted)", fontSize: 14 }}>Reading the results…</div>}
      </div>
    </div>
  );
}
