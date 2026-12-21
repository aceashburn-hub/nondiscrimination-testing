import Link from "next/link";

export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#4F46E5" />
      <rect x="8" y="12" width="6" height="13" rx="2" fill="#fff" />
      <rect x="18" y="12" width="6" height="13" rx="2" fill="#C7D2FE" />
      <rect x="6" y="7.5" width="20" height="2.5" rx="1.25" fill="#fff" />
    </svg>
  );
}

export function Logo({ dark = false, showWord = true }: { dark?: boolean; showWord?: boolean }) {
  return (
    <Link href="/" aria-label="ParityIQ home" style={{ display: "flex", alignItems: "center", gap: 10, color: dark ? "#fff" : "#0F172A" }}>
      <Mark />
      {showWord && (
        <span style={{ fontWeight: 800, fontSize: 18, letterSpacing: "-0.03em" }}>
          Parity<span style={{ color: dark ? "#A5B4FC" : "#4F46E5" }}>IQ</span>
        </span>
      )}
    </Link>
  );
}
