import { sessionId } from "@/lib/session";
import { NextResponse } from "next/server";
import { runAll } from "@/lib/data";
import { answer, resultsContext } from "@/lib/ai";

export const maxDuration = 60;

export async function POST(req: Request) {
  const { question, planId } = (await req.json().catch(() => ({}))) as { question?: string; planId?: string };
  const q = question?.trim().slice(0, 1000);
  if (!q) return NextResponse.json({ error: "Ask a question." }, { status: 400 });
  const { plans, runs } = await runAll(await sessionId());
  const scope = plans.find((p) => p.id === planId)?.id;
  return NextResponse.json(await answer(q, resultsContext(plans, runs), scope));
}
