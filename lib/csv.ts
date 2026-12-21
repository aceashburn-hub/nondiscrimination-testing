import type { CensusRow } from "@/engine/types";

/** Parse a census CSV (RFC 4180 quoting). Numbers become numbers; blanks become null. */
export function parseCsv(text: string): CensusRow[] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  if (!head) return [];
  const keys = head.map((h) => h.trim());
  return body.map((r) =>
    Object.fromEntries(keys.map((k, i) => {
      const v = (r[i] ?? "").trim();
      return [k, v === "" ? null : /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v];
    })),
  );
}

/** Columns the engine needs, by plan kind. Used to give a clear error before running. */
export const REQUIRED = {
  retirement: ["Employee_ID", "HCE", "Eligible", "Plan_Comp_401a17", "Elective_Deferral_$", "Employer_Match_$", "After_Tax_$", "Excludable_410b"],
  health: ["Employee_ID", "HCE", "HCI_105h", "Eligible", "Enrolled", "Excludable_105h", "Employer_Premium_$", "Total_Premium_$"],
} as const;
