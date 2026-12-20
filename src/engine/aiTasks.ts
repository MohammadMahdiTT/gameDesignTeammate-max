import type { AudienceSegment, GameProject, Lens, LensAnalysis, LLMConfig, SimilarGame, Verdict } from "@/types";
import { buildPrompt, type AiTask } from "./prompt";
import { callLLM, parseLooseJson } from "./llm";

/** اجرای یک وظیفهٔ مدل زبانی و تبدیل خروجی JSON به ساختار برنامه */
type PromptOpts = Omit<Parameters<typeof buildPrompt>[0], "task">;
async function ask<T>(cfg: LLMConfig, task: AiTask, opts: PromptOpts): Promise<T> {
  const { system, user } = buildPrompt({ ...opts, task });
  const text = await callLLM(cfg, [{ role: "system", content: system }, { role: "user", content: user }], {
    json: true,
    maxTokens: task === "similar" ? 3200 : 2400,
  });
  const parsed = parseLooseJson<T>(text);
  if (!parsed) {
    throw new Error(
      "مدل JSON معتبر برنگرداند. دوباره تلاش کنید یا مدل قوی‌تری انتخاب کنید. متن خام:\n" + text.slice(0, 400),
    );
  }
  return parsed;
}

const toVerdict = (v: unknown): Verdict =>
  v === "power" || v === "watch" || v === "risk" ? v : v === "strength" ? "power" : "watch";

const strArr = (v: unknown, max = 8): string[] =>
  Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim()).slice(0, max).map(String) : [];

/** تحلیل یک لنز با مدل زبانی */
export async function aiLensAnalysis(
  cfg: LLMConfig,
  o: {
    project: GameProject;
    audience: AudienceSegment[];
    lens: Lens;
    perspectiveId: string;
    similar?: SimilarGame[];
    history?: string[];
  },
): Promise<LensAnalysis> {
  const r = await ask<{
    headline?: string;
    verdict?: string;
    score?: number;
    findings?: unknown;
    actions?: unknown;
    questions?: unknown;
    similarGames?: { title?: string; why?: string; takeaway?: string }[];
  }>(cfg, "lens", {
    project: o.project,
    audience: o.audience,
    lens: o.lens,
    perspectiveId: o.perspectiveId,
    similar: o.similar,
    extra: o.history?.length
      ? ["## تحلیل‌های قبلی شما (برای پیوستگی بحث)", ...o.history.map((h) => `- ${h}`)].join("\n")
      : "",
  });

  const score = Math.max(0, Math.min(100, Math.round(Number(r.score ?? 60) || 60)));
  return {
    id: `${o.lens.n}-${o.perspectiveId}-${Date.now()}`,
    lensId: o.lens.n,
    perspectiveId: o.perspectiveId,
    mode: "ai",
    verdict: toVerdict(r.verdict),
    score,
    createdAt: Date.now(),
    headline: r.headline?.trim() || `تحلیل «${o.lens.fa}» با مدل زبانی.`,
    findings: strArr(r.findings, 7),
    actions: strArr(r.actions, 6),
    questions: strArr(r.questions, 5),
    notes: "",
  };
}

export interface AiSimilarResult {
  games: { title: string; year?: number; genre?: string[]; why: string; takeaway: string; score?: number }[];
  gap?: string;
  differentiation?: string;
  warnings?: string[];
}

export async function aiSimilarGames(
  cfg: LLMConfig,
  project: GameProject,
  audience: AudienceSegment[],
): Promise<AiSimilarResult> {
  const r = await ask<AiSimilarResult>(cfg, "similar", { project, audience });
  const games = (r.games ?? [])
    .filter((g) => g && g.title)
    .map((g) => ({
      title: String(g.title),
      year: g.year ? Number(g.year) : undefined,
      genre: Array.isArray(g.genre) ? g.genre.map(String) : [],
      why: g.why ?? "",
      takeaway: g.takeaway ?? "",
      score: Math.max(20, Math.min(99, Math.round(Number(g.score ?? 70) || 70))),
    }));
  if (!games.length) throw new Error("مدل هیچ بازی‌ای برنگرداند.");
  return { games, gap: r.gap, differentiation: r.differentiation, warnings: r.warnings ?? [] };
}

export interface AiAudienceResult {
  summary?: string;
  segments?: { name?: string; risk?: string; because?: string; fit?: string }[];
  contradictions?: string[];
  testQuestions?: string[];
  dataGaps?: string[];
}

export async function aiAudienceInsight(
  cfg: LLMConfig,
  project: GameProject,
  audience: AudienceSegment[],
): Promise<AiAudienceResult> {
  return ask<AiAudienceResult>(cfg, "audience", { project, audience });
}

export interface AiReportResult {
  summary?: string;
  strengths?: string[];
  risks?: string[];
  missingData?: string[];
  priorities?: { title?: string; why?: string; how?: string }[];
  lensNext?: string[];
  oneLiner?: string;
}

export async function aiReport(cfg: LLMConfig, project: GameProject, audience: AudienceSegment[]): Promise<AiReportResult> {
  return ask<AiReportResult>(cfg, "report", { project, audience });
}
