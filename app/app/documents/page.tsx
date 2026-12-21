import Link from "next/link";
import { runAll } from "@/lib/data";
import { DOCS, DocLink } from "@/components/DocLinks";
import { StatusPill, verdictText } from "@/components/ui";

export default async function Documents() {
  const { plans, runs } = await runAll();
  const sample = plans.map((p, i) => ({ p, r: runs[i] })).filter(({ p }) => DOCS.plans[p.id]);
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 16, alignItems: "center", marginBottom: 20 }}>
        <p style={{ fontSize: 14, color: "#475569", margin: 0, maxWidth: 760 }}>
          Source files for each current plan: a plan summary, the census with expected results, and a census CSV, plus the answer key used to check the engine.
          All employers and employees in these files are fictitious. Upload any census CSV on <Link href="/app/add">Add plan</Link> to see it tested.
        </p>
        <a href={`/documents/${DOCS.bundle.file}`} download className="btn">Download all ({(DOCS.bundle.bytes / 1e6).toFixed(1)} MB)</a>
      </div>

      <section className="card" style={{ marginBottom: 20 }}>
        <h2 className="h">Answer key and test list</h2>
        <p className="sub">Expected results for all 10 plans, and every test with its legal basis</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 10 }}>
          {DOCS.shared.map((d) => <DocLink key={d.file} d={d} />)}
        </div>
      </section>

      {(["retirement", "health"] as const).map((kind) => (
        <section key={kind} style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, margin: "0 0 12px" }}>{kind === "retirement" ? "Retirement plans" : "Health and cafeteria plans"}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))", gap: 16 }}>
            {sample.filter(({ p }) => p.kind === kind).map(({ p, r }) => (
              <article key={p.id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
                  <div>
                    <div className="eyebrow">{p.id} · {p.design}</div>
                    <h3 className="h" style={{ marginTop: 4 }}><Link href={`/app/plans/${p.id}`} style={{ color: "var(--ink)" }}>{p.name}</Link></h3>
                  </div>
                  <StatusPill status={r.verdict}>{verdictText(r).split(",")[0]}</StatusPill>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 14 }}>
                  {DOCS.plans[p.id].map((d) => <DocLink key={d.file} d={d} />)}
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
