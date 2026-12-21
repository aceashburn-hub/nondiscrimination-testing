import { REGISTRY } from "@/engine/registry";
import { LIMITS } from "@/engine/limits";
import docs from "@/content/tests.json";

type Doc = { what: string; formula: string; pass: string; note?: string };
const DOCS = docs as Record<string, Doc>;
const GROUPS = [
  ["Retirement plans", (d: string) => d === "retirement"],
  ["Health and cafeteria plans", (d: string) => d === "health"],
  ["Fairness screens (both)", (d: string) => d === "both"],
] as const;

export default function TestLibrary() {
  const lim = LIMITS[2026];
  return (
    <>
      <p style={{ fontSize: 14, color: "#475569", margin: "0 0 16px", maxWidth: 820 }}>
        Every test ParityIQ runs, with its legal basis, how it is computed and what it takes to pass. Tests are defined in code as one entry each, so adding a test means adding one definition.
      </p>
      <div className="card" style={{ marginBottom: 20, display: "flex", flexWrap: "wrap", gap: "8px 28px", fontSize: 13 }}>
        <b>2026 IRS limits</b>
        <span>402(g) <span className="num">${lim.deferral402g.toLocaleString()}</span></span>
        <span>415(c) <span className="num">${lim.additions415c.toLocaleString()}</span></span>
        <span>401(a)(17) pay cap <span className="num">${lim.comp401a17.toLocaleString()}</span></span>
        <span>HCE pay <span className="num">${lim.hceComp.toLocaleString()}</span></span>
        <span>Key officer <span className="num">${lim.keyOfficerComp.toLocaleString()}</span></span>
        <span>Health FSA <span className="num">${lim.healthFsa.toLocaleString()}</span></span>
      </div>
      {GROUPS.map(([title, match]) => (
        <section key={title} style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, margin: "0 0 12px" }}>{title}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))", gap: 16 }}>
            {REGISTRY.filter((t) => match(t.domain)).map((t) => {
              const d = DOCS[t.id];
              return (
                <article key={t.id} id={t.id} className="card" style={{ scrollMarginTop: 80 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
                    <h3 className="h">{t.name}</h3>
                    <span className="pill" style={{ background: "var(--brand-l)", color: "var(--brand-d)" }}>{t.citation}</span>
                  </div>
                  {d && (
                    <dl style={{ fontSize: 13, lineHeight: 1.55, margin: "12px 0 0", color: "#334155" }}>
                      <dd style={{ margin: "0 0 10px" }}>{d.what}</dd>
                      <dt style={{ fontWeight: 600, color: "var(--muted)", fontSize: 12 }}>How it is computed</dt><dd style={{ margin: "2px 0 10px" }}>{d.formula}</dd>
                      <dt style={{ fontWeight: 600, color: "var(--muted)", fontSize: 12 }}>Pass rule</dt><dd style={{ margin: "2px 0 0" }}>{d.pass}</dd>
                      {d.note && <dd style={{ margin: "8px 0 0", color: "var(--muted)" }}>{d.note}</dd>}
                    </dl>
                  )}
                  {t.countsTowardVerdict === false && <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 10 }}>An alternative inside the overall 105(h) test, so it does not count on its own.</div>}
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
