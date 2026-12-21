import { sessionId } from "@/lib/session";
import { NextResponse } from "next/server";
import { runAll } from "@/lib/data";
import { advise } from "@/lib/advisor";
import { advisorMemo, resultsContext } from "@/lib/ai";

export const maxDuration = 60;

export async function POST(req: Request) {
  const { planId } = (await req.json().catch(() => ({}))) as { planId?: string };
  const { plans, runs } = await runAll(await sessionId());
  const i = plans.findIndex((p) => p.id === planId);
  if (i < 0) return NextResponse.json({ error: "Unknown plan." }, { status: 404 });
  const memo = await advisorMemo(plans[i], runs[i], advise(plans[i], runs[i]), resultsContext(plans, runs));
  return NextResponse.json(memo);
}
