import { NextResponse } from "next/server";
import { db, savePlan } from "@/lib/data";
import { COOKIE, sessionId } from "@/lib/session";
import type { Plan } from "@/engine/types";

export async function POST(req: Request) {
  if (!db()) return NextResponse.json({ error: "Saving needs the database, which is not connected." }, { status: 501 });
  const p = (await req.json().catch(() => null)) as Plan | null;
  if (!p || !/^U[A-Z0-9]{4,16}$/.test(p.id) || !Array.isArray(p.census) || p.census.length > 20000 || !["retirement", "health"].includes(p.kind))
    return NextResponse.json({ error: "That plan could not be read." }, { status: 400 });
  const sid = (await sessionId()) ?? crypto.randomUUID();
  try {
    await savePlan({ ...p, name: String(p.name).slice(0, 120), source: "user" }, sid);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Save failed." }, { status: 500 });
  }
  const res = NextResponse.json({ ok: true, id: p.id });
  res.cookies.set(COOKIE, sid, { httpOnly: true, sameSite: "lax", secure: true, maxAge: 60 * 60 * 24 * 90, path: "/" });
  return res;
}
