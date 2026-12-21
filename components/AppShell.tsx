"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Mark } from "./Logo";

// Navigation lives here as data: add a page by adding a line.
const NAV = [
  { href: "/app", label: "Overview", icon: "M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z" },
  { href: "/app/compare", label: "Compare", icon: "M4 20V10M10 20V4M16 20v-8M22 20H2" },
  { href: "/app/tests", label: "Test library", icon: "M4 4h16v16H4zM8 8h8M8 12h8M8 16h5" },
  { href: "/app/ask", label: "Ask", icon: "M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z" },
  { href: "/app/add", label: "Add plan", icon: "M12 5v14M5 12h14" },
  { href: "/app/documents", label: "Documents", icon: "M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h6" },
];
const TITLES: [RegExp, string][] = [
  [/^\/app\/plans\//, "Plan report"],
  [/^\/app\/compare/, "Compare plans"],
  [/^\/app\/tests/, "Test library"],
  [/^\/app\/ask/, "Ask about your plans"],
  [/^\/app\/add/, "Add a plan"],
  [/^\/app\/documents/, "Plan documents"],
  [/^\/app/, "Overview"],
];
const SEG = [["all", "All"], ["retirement", "Retirement"], ["health", "Health"]] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const path = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const type = params.get("type") ?? "all";
  const title = TITLES.find(([re]) => re.test(path))?.[1] ?? "ParityIQ";
  const showFilter = path === "/app" || path === "/app/compare";
  const active = (href: string) => (href === "/app" ? path === "/app" || path.startsWith("/app/plans") : path.startsWith(href));

  const setType = (t: string) => router.replace(t === "all" ? path : `${path}?type=${t}`, { scroll: false });
  const share = async () => {
    await navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <aside className="noprint" style={{ width: open ? 240 : 64, flex: "none", background: "var(--night)", color: "#CBD5E1", padding: "16px 10px", display: "flex", flexDirection: "column", position: "sticky", top: 0, height: "100vh", transition: "width .15s" }}>
        <Link href="/" aria-label="ParityIQ home" style={{ display: "flex", alignItems: "center", gap: 10, color: "#fff", padding: "4px 6px 16px" }}>
          <Mark />
          {open && <span style={{ fontWeight: 800, fontSize: 18, letterSpacing: "-0.03em" }}>Parity<span style={{ color: "#A5B4FC" }}>IQ</span></span>}
        </Link>
        {open && (
          <div style={{ background: "var(--night2)", border: "1px solid var(--night3)", color: "#F1F5F9", borderRadius: 8, padding: "10px 12px", fontSize: 13, marginBottom: 18 }}>
            <span style={{ display: "block", fontSize: 11, color: "#94A3B8" }}>Workspace</span>Current plans · 2026
          </div>
        )}
        <nav aria-label="App" style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1 }}>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-label={n.label} aria-current={active(n.href) ? "page" : undefined}
              style={{ display: "flex", gap: 10, alignItems: "center", padding: "9px 10px", borderRadius: 8, fontSize: 14, fontWeight: 500, color: active(n.href) ? "#fff" : "#94A3B8", background: active(n.href) ? "var(--brand)" : "transparent" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={n.icon} /></svg>
              {open && <span>{n.label}</span>}
            </Link>
          ))}
        </nav>
        <button type="button" onClick={() => setOpen(!open)} aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
          style={{ display: "flex", gap: 10, alignItems: "center", background: "transparent", border: 0, borderTop: "1px solid var(--night2)", color: "#94A3B8", fontSize: 13, padding: "12px 10px 4px", cursor: "pointer" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={open ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} /></svg>
          {open && <span>Collapse</span>}
        </button>
      </aside>

      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <div className="noprint" style={{ position: "sticky", top: 0, zIndex: 5, minHeight: 56, background: "#fff", borderBottom: "1px solid var(--line)", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px 16px", padding: "8px 24px" }}>
          <h1 style={{ fontSize: 17, fontWeight: 700, margin: 0, flex: 1, minWidth: 160 }}>{title}</h1>
          <label htmlFor="py" className="sr">Plan year</label>
          <select id="py" className="in" style={{ padding: "7px 10px" }} defaultValue="2026"><option value="2026">Plan year 2026</option></select>
          {showFilter && (
            <div role="group" aria-label="Plan type" style={{ display: "flex", border: "1px solid var(--line)", borderRadius: 8, padding: 2, background: "var(--canvas)" }}>
              {SEG.map(([v, l]) => (
                <button key={v} type="button" aria-pressed={type === v} onClick={() => setType(v)}
                  style={{ border: 0, borderRadius: 6, padding: "5px 12px", fontSize: 13, fontWeight: 600, cursor: "pointer", background: type === v ? "#fff" : "transparent", color: type === v ? "var(--ink)" : "var(--muted)", boxShadow: type === v ? "0 1px 2px rgba(15,23,42,.08)" : "none" }}>{l}</button>
              ))}
            </div>
          )}
          <button type="button" className="btn2" onClick={share}>{copied ? "Link copied" : "Share"}</button>
          <button type="button" className="btn" onClick={() => window.print()}>Export PDF</button>
        </div>
        <main style={{ padding: 24, maxWidth: 1360, width: "100%" }}>{children}</main>
      </div>
    </div>
  );
}
