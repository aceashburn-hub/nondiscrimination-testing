import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { Plan, PlanRun } from "@/engine/types";
import type { Advice } from "./advisor";
import { money } from "@/components/ui";

// Claude writes the advisor memo and answers questions. It only ever sees computed
// test results and priced fixes, never the employee census.
// Change a model or effort in MEMO or ASK below; nothing else in the app names them.
type Route = { model: string; effort: "low" | "medium" | "high"; maxTokens: number; fallbacks: boolean };
/** Advisor memo: the cheapest current model too, with room for a longer memo. */
export const MEMO: Route = { model: "claude-haiku-5-5", effort: "low", maxTokens: 4000, fallbacks: false };
/** Ask: the cheapest current model at low effort, with a short answer cap, to keep token use down.
 *  Haiku has no server-side refusal fallback, so none is requested. */
export const ASK: Route = { model: "claude-haiku-5-5", effort: "low", maxTokens: 2000, fallbacks: false };

const SYSTEM = `You are ParityIQ's benefits compliance analyst. You explain nondiscrimination test results for 401(k) and health plans to HR leaders and executives.
Rules:
- Use only the numbers in the results provided. Never invent a figure, plan or test.
- Lead with the answer in one or two sentences, then the supporting numbers.
- Plain English; define a term (HCE, NHCE, ADP) the first time it matters.
- Keep answers under 250 words unless asked for more. Use short Markdown bullets where they help; no tables.
- Results are informational, not legal or tax advice. Say so only if asked for a legal opinion.`;

export const hasAI = () => Boolean(process.env.ANTHROPIC_API_KEY);

/** A compact, stable text form of the results: cached as the prompt prefix. */
export function resultsContext(plans: Plan[], runs: PlanRun[]) {
  return runs
    .map((r, i) => {
      const p = plans[i];
      const lines = r.results.map((t) => `  - ${t.name} (${t.citation}): ${t.status.toUpperCase()}${t.countsTowardVerdict ? "" : " [alternative]"}; ${t.summary}${t.margin != null ? ` Margin ${t.margin}.` : ""}`);
      return `Plan ${p.id}: ${p.name} (${p.kind}; ${p.type}; ${p.census.length} employees). Verdict: ${r.verdict}.\n${lines.join("\n")}`;
    })
    .join("\n\n");
}

const adviceText = (a: Advice[]) =>
  a.map((x) => `${x.testName} (${x.status}): ${x.summary}\n${x.fixes.map((f) => `  - ${f.title}: cost ${f.cost != null ? money(f.cost) : "design change"}; affects ${f.affects}; result ${f.outcome}. ${f.detail}`).join("\n")}`).join("\n\n");

async function ask(route: Route, context: string, question: string): Promise<string> {
  const client = new Anthropic();
  const params = {
    model: route.model,
    max_tokens: route.maxTokens,
    ...(route.fallbacks ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" } : {}),
    thinking: { type: "adaptive" },
    output_config: { effort: route.effort },
    system: [
      { type: "text", text: SYSTEM },
      { type: "text", text: `Current results, plan year 2026:\n\n${context}`, cache_control: { type: "ephemeral" } },
    ],
    messages: [{ role: "user", content: question }],
  };
  // Cast: the fallbacks beta may be newer than the installed SDK's types.
  const res = await client.beta.messages.create(params as unknown as Parameters<typeof client.beta.messages.create>[0]) as Anthropic.Beta.BetaMessage;
  if (res.stop_reason === "refusal") return "I can't help with that question. Try asking about a plan's test results or fixes.";
  const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
  return res.stop_reason === "max_tokens" ? `${text}\n\n(The answer was cut short.)` : text;
}

function friendly(e: unknown) {
  if (e instanceof Anthropic.RateLimitError) return "The AI service is busy right now. Please try again in a minute.";
  if (e instanceof Anthropic.AuthenticationError) return "The AI key on this deployment is not valid.";
  if (e instanceof Anthropic.APIError) return `The AI service returned an error (${e.status}).`;
  return "The AI service could not be reached.";
}

export async function advisorMemo(plan: Plan, run: PlanRun, advice: Advice[], ctx: string) {
  if (!advice.length) return { text: `${plan.name} passes every counted test, so no corrective action is needed.`, ai: false };
  if (!hasAI()) return { text: fallbackMemo(plan, advice), ai: false };
  try {
    const text = await ask(MEMO, ctx, `Write a short advisor memo for ${plan.name} (plan ${plan.id}) to its CFO. Recommend which fix to make this year and what to change for next year, and why. Use these engine-priced options:\n\n${adviceText(advice)}`);
    return { text, ai: true };
  } catch (e) {
    return { text: `${friendly(e)}\n\n${fallbackMemo(plan, advice)}`, ai: false };
  }
}

export async function answer(question: string, ctx: string, scope?: string) {
  if (!hasAI()) return { text: "AI answers are switched off on this deployment (no ANTHROPIC_API_KEY). Every number is still on the plan reports and the Compare page.", ai: false };
  try {
    return { text: await ask(ASK, ctx, scope ? `Question about plan ${scope}: ${question}` : question), ai: true };
  } catch (e) {
    return { text: friendly(e), ai: false };
  }
}

/** Used when no API key is set: a plain memo assembled from the priced fixes. */
function fallbackMemo(plan: Plan, advice: Advice[]) {
  const lines = [`## ${plan.name}: what to fix`];
  for (const a of advice) {
    lines.push(`**${a.testName}.** ${a.summary}`);
    const priced = a.fixes.filter((f) => f.cost != null).sort((x, y) => x.cost! - y.cost!);
    const best = priced[0] ?? a.fixes[0];
    if (best) lines.push(`- Recommended now: **${best.title}**${best.cost != null ? ` (about ${money(best.cost)})` : ""}. ${best.detail}`);
    for (const f of a.fixes.filter((f) => f !== best)) lines.push(`- Also possible: ${f.title}${f.cost != null ? ` (about ${money(f.cost)})` : ""}.`);
  }
  lines.push("This memo was assembled by the engine. Add an ANTHROPIC_API_KEY for a written analysis.");
  return lines.join("\n");
}
