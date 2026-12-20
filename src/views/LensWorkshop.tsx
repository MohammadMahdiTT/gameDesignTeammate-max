import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/store";
import { Bar, Btn, Empty, Panel, ScoreRing, SectionTitle, VerdictBadge } from "@/components/ui";
import { CATEGORY_MAP } from "@/data/lensCategories";
import { PERSPECTIVES, PERSPECTIVE_MAP } from "@/data/perspectives";
import { analyzeLens } from "@/engine/lensEngine";
import { findSimilarGames } from "@/engine/similarity";
import { aiLensAnalysis } from "@/engine/aiTasks";
import { buildPrompt } from "@/engine/prompt";
import type { LensAnalysis } from "@/types";

export default function LensWorkshop({ lensN, go }: { lensN: number | null; go: (t: string) => void }) {
  const { state, lenses, dispatch, toast } = useStore();
  const { project, audience, analyses, ui, llm } = state;
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [spinning, setSpinning] = useState(false);

  const lens = useMemo(
    () => lenses.find((l) => l.n === (lensN ?? ui.lastLens ?? 1)) ?? lenses[0],
    [lenses, lensN, ui.lastLens],
  );

  const perspId = ui.perspective;
  const persp = PERSPECTIVE_MAP[perspId] ?? PERSPECTIVES[0];
  const cat = lens ? CATEGORY_MAP[lens.cat] : undefined;

  const current = useMemo(
    () => analyses.find((a) => a.lensId === lens?.n && a.perspectiveId === perspId) ?? null,
    [analyses, lens?.n, perspId],
  );

  const sameLens = useMemo(
    () => analyses.filter((a) => a.lensId === lens?.n).sort((a, b) => b.createdAt - a.createdAt),
    [analyses, lens?.n],
  );

  const similar = useMemo(() => (lens ? findSimilarGames(project, 6) : []), [project, lens]);

  useEffect(() => {
    if (lens && ui.lastLens !== lens.n) dispatch({ t: "setUI", v: { lastLens: lens.n } });
  }, [lens, ui.lastLens, dispatch]);

  const runEngine = () => {
    setSpinning(true);
    setTimeout(() => setSpinning(false), 650);
    const a = analyzeLens(lens, project, audience, perspId);
    dispatch({ t: "upsertAnalysis", v: a });
    toast(`لنز ${lens.n} از زاویهٔ «${persp.fa}» تحلیل شد`, "win");
  };

  const runAi = async () => {
    setLoading(true);
    setErr("");
    try {
      const history = sameLens.slice(0, 3).map((a) => `${a.headline} (${PERSPECTIVE_MAP[a.perspectiveId]?.fa ?? ""})`);
      const a = await aiLensAnalysis(llm, { project, audience, lens, perspectiveId: perspId, similar, history });
      dispatch({ t: "upsertAnalysis", v: a });
      toast("تحلیل مدل زبانی ثبت شد", "win");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "خطای نامشخص");
    } finally {
      setLoading(false);
    }
  };

  const prompt = useMemo(() => {
    const { system, user } = buildPrompt({ task: "lens", project, audience, lens, perspectiveId: perspId, similar });
    return `${system}\n\n---\n\n${user}`;
  }, [project, audience, lens, perspId, similar]);

  // همهٔ هوک‌ها بالای این خط هستند
  if (!lens) return <Empty icon="🃏" text="لنزی پیدا نشد." />;

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      toast("پرامپت کپی شد", "win");
    } catch {
      toast("کپی ناموفق بود", "warn");
    }
  };

  const saveNotes = (notes: string) => {
    if (!current) {
      const a = analyzeLens(lens, project, audience, perspId);
      dispatch({ t: "upsertAnalysis", v: { ...a, notes } });
      toast("یادداشت ذخیره شد (با تحلیل داخلی این لنز)", "info");
      return;
    }
    dispatch({ t: "patchAnalysis", id: current.id, v: { notes } });
  };

  const idx = lenses.findIndex((l) => l.n === lens.n);
  const prev = lenses[(idx - 1 + lenses.length) % lenses.length];
  const next = lenses[(idx + 1) % lenses.length];

  return (
    <div className="space-y-5">
      {/* lens card */}
      <Panel holo className="relative overflow-hidden p-5">
        <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${cat?.color ?? ""} opacity-30`} />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-64 flex-1">
            <div className="flex items-center gap-2">
              <span className="mono rounded-lg bg-void/60 px-2 py-1 text-[11px] font-bold text-neon">
                لنز {String(lens.n).padStart(3, "0")}
              </span>
              <span className="chip">
                {cat?.emoji} {cat?.fa}
              </span>
              {lens.custom && <span className="chip">✏️ لنز سفارشی</span>}
            </div>
            <h1 className="title-glow mt-3 text-2xl font-black text-white sm:text-3xl">{lens.fa}</h1>
            <div className="mono text-xs text-slate-400">{lens.en}</div>
            <p className="mt-3 max-w-3xl text-sm leading-8 text-slate-200">{lens.desc}</p>
          </div>
          <div className="flex flex-col gap-2">
            <Btn variant="ghost" onClick={() => go(`workshop:${prev.n}`)}>
              ← لنز {prev.n}
            </Btn>
            <Btn variant="ghost" onClick={() => go(`workshop:${next.n}`)}>
              لنز {next.n} →
            </Btn>
            <Btn variant="ghost" onClick={() => go("lenses")}>
              🃏 همهٔ کارت‌ها
            </Btn>
          </div>
        </div>

        <div className="relative mt-5 grid gap-2 md:grid-cols-2">
          {lens.q.map((q, i) => (
            <div key={i} className="rounded-xl border border-white/8 bg-void/40 p-3 text-xs leading-6 text-slate-300">
              <span className="mono text-neon">Q{i + 1}</span> {q}
            </div>
          ))}
        </div>
      </Panel>

      {/* perspective + actions */}
      <Panel className="p-5">
        <SectionTitle
          icon={<span>🎭</span>}
          title="از کدام زاویه نگاه کنیم؟"
          subtitle="هر زاویه، لحن و اولویت تحلیل را عوض می‌کند؛ یک لنز را با چند زاویه بسنجید تا تصمیم بهتری بگیرید."
        />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {PERSPECTIVES.map((p) => (
            <button
              key={p.id}
              onClick={() => dispatch({ t: "setUI", v: { perspective: p.id } })}
              className={`rounded-xl border p-3 text-center transition ${
                p.id === perspId
                  ? `border-arcade/70 bg-gradient-to-br ${p.color} text-white`
                  : "border-white/10 bg-white/3 text-slate-300 hover:border-arcade/40"
              }`}
            >
              <div className="text-xl">{p.emoji}</div>
              <div className="mt-1 text-[11px] font-bold leading-4">{p.fa}</div>
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-xl border border-white/10 bg-white/3 p-3 text-xs leading-6 text-slate-300">
          <b className="text-white">{persp.emoji} {persp.fa}: </b>
          {persp.tone}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Btn variant="primary" onClick={runEngine}>
            <span className={spinning ? "dice-spin inline-block" : ""}>⚙️</span> تحلیل با موتور داخلی
          </Btn>
          <Btn variant="neon" onClick={runAi} disabled={loading}>
            {loading ? "…در حال فکر کردن" : "🤖 تحلیل با مدل زبانی"}
          </Btn>
          <Btn variant="ghost" onClick={copyPrompt}>
            📋 کپی پرامپت این لنز
          </Btn>
        </div>
        {err && (
          <div className="mt-3 rounded-xl border border-rose-400/40 bg-rose-400/10 p-3 text-xs leading-6 text-rose-200">
            {err}
          </div>
        )}
      </Panel>

      {/* result */}
      {current ? (
        <Panel className="rise p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <ScoreRing value={current.score} label={current.mode === "ai" ? "AI" : "موتور"} />
              <div>
                <VerdictBadge v={current.verdict} />
                <h2 className="mt-2 max-w-2xl text-lg font-extrabold leading-8 text-white">{current.headline}</h2>
                <div className="mono mt-1 text-[10px] text-slate-500">
                  {PERSPECTIVE_MAP[current.perspectiveId]?.fa} ·{" "}
                  {new Date(current.createdAt).toLocaleString("fa-IR")}
                </div>
              </div>
            </div>
            <Btn variant="ghost" onClick={() => dispatch({ t: "removeAnalysis", id: current.id })}>
              🗑️ حذف این تحلیل
            </Btn>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {[
              { title: "یافته‌ها", icon: "🔍", items: current.findings, cls: "text-slate-200" },
              { title: "اقدام‌های پیشنهادی", icon: "✅", items: current.actions, cls: "text-emerald-200" },
            ].map((b) => (
              <div key={b.title} className="rounded-xl border border-white/8 bg-white/2 p-4">
                <h3 className="text-sm font-bold text-white">
                  {b.icon} {b.title}
                </h3>
                <ul className="mt-2 space-y-2">
                  {b.items.length ? (
                    b.items.map((f, i) => (
                      <li key={i} className={`text-xs leading-7 ${b.cls}`}>
                        <span className="mono text-slate-500">{i + 1}.</span> {f}
                      </li>
                    ))
                  ) : (
                    <li className="text-xs text-slate-500">موردی نیست.</li>
                  )}
                </ul>
              </div>
            ))}
            {current.questions.length > 0 && (
              <div className="rounded-xl border border-gold/25 bg-gold/8 p-4">
                <h3 className="text-sm font-bold text-amber-100">❓ پرسش‌هایی که باید خودتان جواب بدهید</h3>
                <ul className="mt-2 space-y-2">
                  {current.questions.map((q, i) => (
                    <li key={i} className="text-xs leading-7 text-amber-100/90">
                      • {q}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="rounded-xl border border-arcade/25 bg-arcade/8 p-4">
              <h3 className="text-sm font-bold text-violet-100">📓 یادداشت شما</h3>
              <textarea
                className="field mt-2 min-h-28"
                defaultValue={current.notes}
                onBlur={(e) => saveNotes(e.target.value)}
                placeholder="پاسخ‌های خودتان به پرسش‌های لنز، تصمیم‌هایی که گرفتید، آنچه در پلی‌تست دیدید…"
              />
              <p className="mt-1 text-[10px] text-slate-500">با رفتن از این کادر، یادداشت ذخیره می‌شود.</p>
            </div>
          </div>
        </Panel>
      ) : (
        <Empty icon="🔬" text={`هنوز «${lens.fa}» را از زاویهٔ «${persp.fa}» تحلیل نکرده‌اید. دکمهٔ تحلیل را بزنید.`} />
      )}

      {/* same lens, other perspectives */}
      {sameLens.length > 0 && (
        <Panel className="p-5">
          <SectionTitle icon={<span>🪞</span>} title="همین لنز از زوایای دیگر" subtitle="مقایسهٔ زاویه‌ها، بهترین راه تصمیم‌گیری است." />
          <div className="grid gap-2 sm:grid-cols-2">
            {sameLens.map((a: LensAnalysis) => (
              <button
                key={a.id}
                onClick={() => dispatch({ t: "setUI", v: { perspective: a.perspectiveId } })}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-right transition ${
                  a.perspectiveId === perspId ? "border-arcade/60 bg-arcade/10" : "border-white/8 bg-white/2 hover:border-arcade/40"
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-white">
                    {PERSPECTIVE_MAP[a.perspectiveId]?.emoji} {PERSPECTIVE_MAP[a.perspectiveId]?.fa}
                  </div>
                  <div className="mono truncate text-[10px] text-slate-500">{a.headline}</div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="mono text-[10px] text-slate-500">{a.mode === "ai" ? "🤖" : "⚙️"}</span>
                  <VerdictBadge v={a.verdict} score={a.score} />
                </div>
              </button>
            ))}
          </div>
        </Panel>
      )}

      {/* reference games */}
      <Panel className="p-5">
        <SectionTitle icon={<span>🎮</span>} title="زمین مقایسه" subtitle="این بازی‌ها برای این لنز مرجع خوبی‌اند؛ در پرامپت مدل هم ارسال می‌شوند." />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {similar.map((g) => (
            <div key={g.title} className="rounded-xl border border-white/8 bg-white/2 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">{g.title}</span>
                <span className="mono text-[10px] text-neon">{g.score}٪</span>
              </div>
              <Bar value={g.score} className="mt-2" />
              <p className="mt-2 text-[11px] leading-6 text-slate-400">{g.takeaway}</p>
            </div>
          ))}
        </div>
        <div className="mt-3">
          <Btn variant="ghost" onClick={() => go("similar")}>
            تحلیل کامل بازی‌های مشابه →
          </Btn>
        </div>
      </Panel>
    </div>
  );
}
