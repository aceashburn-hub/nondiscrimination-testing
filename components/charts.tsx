// Small SVG charts with no chart library, so they render on the server and print cleanly.

export type MarginRow = { id: string; name: string; margin: number | null; test: string };

/** Horizontal diverging bars: points of headroom on each plan's tightest test. Left of zero fails. */
export function MarginChart({ rows }: { rows: MarginRow[] }) {
  const data = rows.filter((r) => r.margin != null) as (MarginRow & { margin: number })[];
  const max = Math.max(1, ...data.map((r) => Math.abs(r.margin)));
  const W = 640, L = 230, LBL = 62, half = (W - L - 2 * LBL) / 2, zero = L + LBL + half, rowH = 28;
  const H = data.length * rowH + 4;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Margin to limit on each plan's tightest test">
      <line x1={zero} y1={0} x2={zero} y2={H} stroke="#CBD5E1" />
      {data.map((r, i) => {
        const w = Math.max(2, (Math.abs(r.margin) / max) * half);
        const neg = r.margin < 0, y = i * rowH + 6;
        return (
          <g key={r.id}>
            <title>{`${r.name}: ${r.test}, ${r.margin.toFixed(2)} points`}</title>
            <text x={0} y={y + 12} fontSize="12" fill="#334155">{r.name.length > 34 ? r.name.slice(0, 33) + "…" : r.name}</text>
            <rect x={neg ? zero - w : zero} y={y} width={w} height={16} rx={4} fill={neg ? "#F43F5E" : "#10B981"} />
            <text x={neg ? zero - w - 6 : zero + w + 6} y={y + 12} fontSize="12" fontWeight="600" fill="#0F172A"
              textAnchor={neg ? "end" : "start"} fontFamily="JetBrains Mono">{`${r.margin > 0 ? "+" : ""}${r.margin.toFixed(2)}`}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Donut({ parts, total, label }: { parts: { label: string; n: number; color: string }[]; total: number; label: string }) {
  const r = 76, C = 2 * Math.PI * r;
  let off = 0;
  return (
    <div>
      <svg viewBox="0 0 200 200" width="180" style={{ display: "block", margin: "0 auto" }} role="img"
        aria-label={`${label}: ${parts.map((p) => `${p.n} ${p.label}`).join(", ")}`}>
        <g transform="rotate(-90 100 100)" fill="none" strokeWidth="22">
          {parts.filter((p) => p.n).map((p) => {
            const len = (p.n / Math.max(1, total)) * C;
            const el = <circle key={p.label} cx="100" cy="100" r={r} stroke={p.color} strokeDasharray={`${Math.max(0, len - 3)} ${C}`} strokeDashoffset={-off} />;
            off += len;
            return el;
          })}
        </g>
        <text x="100" y="104" textAnchor="middle" fontSize="34" fontWeight="700" fill="#0F172A" fontFamily="JetBrains Mono">{total}</text>
        <text x="100" y="126" textAnchor="middle" fontSize="12" fill="#64748B">{label}</text>
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 14, fontSize: 13 }}>
        {parts.map((p) => (
          <div key={p.label} style={{ display: "flex", justifyContent: "space-between" }}>
            <span><span className="lg" style={{ background: p.color }} />{p.label}</span><b className="num">{p.n}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Tiny bar sparkline for KPI cards: one bar per plan. */
export function Spark({ values, color = "#4F46E5" }: { values: number[]; color?: string }) {
  const max = Math.max(1, ...values.map(Math.abs));
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 28 }} aria-hidden="true">
      {values.map((v, i) => (
        <div key={i} style={{ flex: 1, maxWidth: 14, height: `${Math.max(8, (Math.abs(v) / max) * 100)}%`, background: color, opacity: 0.35 + 0.65 * (Math.abs(v) / max), borderRadius: "3px 3px 0 0" }} />
      ))}
    </div>
  );
}

/** Paired bars: an HCE value against its limit and the NHCE value, on one scale. */
export function PairBars({ items }: { items: { label: string; value: number; color: string; note?: string }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value)) * 1.1;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {items.map((i) => (
        <div key={i.label}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#475569", marginBottom: 4 }}>
            <span>{i.label}</span><b className="num" style={{ color: "#0F172A" }}>{i.value.toFixed(2)}%{i.note ? ` ${i.note}` : ""}</b>
          </div>
          <div style={{ height: 10, background: "#F1F5F9", borderRadius: 4 }}>
            <div style={{ width: `${(i.value / max) * 100}%`, height: 10, background: i.color, borderRadius: 4 }} />
          </div>
        </div>
      ))}
    </div>
  );
}
