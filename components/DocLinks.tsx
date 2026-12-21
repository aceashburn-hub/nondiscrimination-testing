import docs from "@/content/documents.json";

// Downloadable demo documents live in public/documents; content/documents.json lists them.
export type Doc = { label: string; file: string; bytes: number };
export const DOCS = docs as { bundle: Omit<Doc, "label">; shared: Doc[]; plans: Record<string, Doc[]> };

const size = (b: number) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`);
const ext = (f: string) => f.split(".").pop()!.toUpperCase();
const TONE: Record<string, [string, string]> = { DOCX: ["#DBEAFE", "#1D4ED8"], XLSX: ["#D1FAE5", "#047857"], CSV: ["#F1F5F9", "#475569"], ZIP: ["#EEF2FF", "#3730A3"] };

export function DocLink({ d }: { d: Doc }) {
  const [bg, fg] = TONE[ext(d.file)] ?? TONE.CSV;
  return (
    <a href={`/documents/${d.file}`} download style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", border: "1px solid var(--line)", borderRadius: 8, color: "var(--ink)", fontSize: 13 }}>
      <span className="num" style={{ fontSize: 10, fontWeight: 700, background: bg, color: fg, borderRadius: 4, padding: "3px 5px", minWidth: 38, textAlign: "center" }}>{ext(d.file)}</span>
      <span style={{ flex: 1, minWidth: 0 }}>{d.label}</span>
      <span className="num" style={{ fontSize: 11, color: "var(--muted)" }}>{size(d.bytes)}</span>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 4v12M6 10l6 6 6-6M5 20h14" /></svg>
    </a>
  );
}
