import { useMemo, useState } from "react";
import { useStore } from "@/store";
import { Bar, Btn, Empty, Panel, SectionTitle } from "@/components/ui";
import { differentiationNote, findSimilarGames } from "@/engine/similarity";
import { aiSimilarGames, type AiSimilarResult } from "@/engine/aiTasks";
import { buildPrompt } from "@/engine/prompt";

export default function SimilarGames() {
  const { state, dispatch, toast } = useStore();
  const { project, audience, llm } = state;
  const [ai, setAi] = useState<AiSimilarResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const local = useMemo(() => findSimilarGames(project, 16), [project]);
  const note = differentiationNote(local);

  const prompt = useMemo(() => {
    const { system, user } = buildPrompt({ task: "similar", project, audience });
    return `${system}\n\n---\n\n${user}`;
  }, [project, audience]);

  const runAi = async () => {
    setLoading(true);
    setErr("");
    try {
      const r = await aiSimilarGames(llm, project, audience);
      setAi(r);
      toast(`${r.games.length} بازی مشابه از مدل گرفتیم`, "win");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "خطای نامشخص");
    } finally {
      setLoading(false);
    }
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      toast("پرامپت کپی شد — در هر چت‌باتی پیست کنید", "win");
    } catch {
      toast("کپی ناموفق بود؛ پرامپت را دستی انتخاب کنید", "warn");
    }
  };

  const addRef = (title: string) => {
    if (project.references.includes(title)) return toast("این مرجع از قبل ثبت شده", "warn");
    dispatch({ t: "patchProject", v: { references: [...project.references, title] } });
    toast(`«${title}» به مراجع اضافه شد`, "win");
  };

  return (
    <div className="space-y-5">
      <Panel className="holo p-5">
        <SectionTitle
          icon={<span>🧭</span>}
          title="بازی‌های مشابه و رقبا"
          subtitle="موتور داخلی پروفایل شما را با بیش از ۹۰ بازی شناخته‌شده مقایسه می‌کند. با اتصال مدل زبانی، فهرست هوشمندتر و بازارِ خالی‌تر می‌شود."
          right={
            <div className="flex flex-wrap gap-2">
              <Btn variant="ghost" onClick={copyPrompt}>
                📋 کپی پرامپت
              </Btn>
              <Btn variant="primary" onClick={runAi} disabled={loading}>
                {loading ? "…در حال پیدا کردن" : "🤖 پیدا کردن با هوش مصنوعی"}
              </Btn>
            </div>
          }
        />
        <div className="rounded-xl border border-neon/25 bg-neon/8 p-4 text-sm leading-7 text-teal-100">
          <span className="font-bold">🧠 تحلیل تمایز: </span>
          {note}
        </div>
        {!llm.apiKey && (
          <p className="mt-3 text-xs leading-6 text-slate-400">
            بدون کلید API هم کار می‌کند (موتور محلی). برای تحلیل هوشمند، کلید را در «تنظیمات» بگذارید — یا پرامپت آماده را کپی
            کنید و در ChatGPT/Gemini/Claude پیست کنید.
          </p>
        )}
        {err && (
          <div className="mt-3 rounded-xl border border-rose-400/40 bg-rose-400/10 p-3 text-xs leading-6 text-rose-200">
            {err}
          </div>
        )}
      </Panel>

      {ai && (
        <Panel className="rise p-5">
          <SectionTitle icon={<span>🤖</span>} title="نتیجهٔ مدل زبانی" />
          <div className="grid gap-3 md:grid-cols-2">
            {ai.gap && (
              <div className="rounded-xl border border-arcade/30 bg-arcade/10 p-3 text-sm leading-7 text-violet-100">
                <b>جای خالی بازار: </b>
                {ai.gap}
              </div>
            )}
            {ai.differentiation && (
              <div className="rounded-xl border border-gold/30 bg-gold/10 p-3 text-sm leading-7 text-amber-100">
                <b>پیشنهاد تمایز: </b>
                {ai.differentiation}
              </div>
            )}
          </div>
          {ai.warnings?.length ? (
            <ul className="mt-3 space-y-1 text-xs leading-6 text-rose-200">
              {ai.warnings.map((w, i) => (
                <li key={i}>⚠️ {w}</li>
              ))}
            </ul>
          ) : null}
        </Panel>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {(ai?.games.length ? ai.games : local).map((g) => (
          <Panel key={g.title} hover holo className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="truncate text-base font-bold text-white">{g.title}</h3>
                  {g.year && <span className="mono text-[11px] text-slate-500">{g.year}</span>}
                </div>
                <div className="mono mt-0.5 text-[10px] text-neon">{g.genre?.join(" · ")}</div>
              </div>
              <div className="shrink-0 text-center">
                <div className="mono text-lg font-bold text-white">{g.score ?? 0}</div>
                <div className="text-[9px] text-slate-500">شباهت</div>
              </div>
            </div>
            <Bar value={g.score ?? 0} className="mt-3" />
            <p className="mt-3 text-xs leading-6 text-slate-300">{g.why}</p>
            <p className="mt-2 rounded-lg border border-white/8 bg-white/3 p-2 text-xs leading-6 text-slate-400">
              <b className="text-slate-200">درس: </b>
              {g.takeaway}
            </p>
            <div className="mt-3 flex gap-2">
              <Btn variant="ghost" className="text-xs" onClick={() => addRef(g.title)}>
                + افزودن به مراجع
              </Btn>
            </div>
          </Panel>
        ))}
      </div>

      {!local.length && <Empty icon="🎮" text="پروفایل بازی‌تان هنوز خالی است؛ ژانر و کلیدواژه‌ها را در بخش «پروفایل بازی» بنویسید." />}
    </div>
  );
}
