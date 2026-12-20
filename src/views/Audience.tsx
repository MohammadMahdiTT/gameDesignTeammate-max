import { useMemo, useState } from "react";
import { useStore, newSegment } from "@/store";
import { Bar, Btn, Empty, Field, Panel, SectionTitle, TagInput } from "@/components/ui";
import { MOTIVATIONS, PLATFORM_LABELS, SKILL_LEVELS } from "@/data/audience";
import { aiAudienceInsight, type AiAudienceResult } from "@/engine/aiTasks";
import { buildPrompt } from "@/engine/prompt";
import type { AudienceSegment, PlatformId } from "@/types";

const PLATFORMS: PlatformId[] = ["pc", "console", "mobile", "web", "vr", "boardgame"];

const RISK_CLS: Record<string, string> = {
  high: "text-rose-300 border-rose-400/40 bg-rose-400/10",
  mid: "text-amber-300 border-amber-400/40 bg-amber-400/10",
  low: "text-emerald-300 border-emerald-400/40 bg-emerald-400/10",
};

function SegmentCard({ seg }: { seg: AudienceSegment }) {
  const { state, dispatch } = useStore();
  const set = (v: Partial<AudienceSegment>) =>
    dispatch({ t: "setAudience", v: state.audience.map((s) => (s.id === seg.id ? { ...s, ...v } : s)) });
  const remove = () => dispatch({ t: "setAudience", v: state.audience.filter((s) => s.id !== seg.id) });

  return (
    <Panel hover className="p-4">
      <div className="flex items-center justify-between gap-2">
        <input className="field flex-1 font-bold" value={seg.name} onChange={(e) => set({ name: e.target.value })} />
        <Btn variant="ghost" onClick={remove} title="حذف قطعه">
          🗑️
        </Btn>
      </div>
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>سهم از مخاطب</span>
          <span className="mono text-white">{seg.share}٪</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={seg.share}
          onChange={(e) => set({ share: Number(e.target.value) })}
          className="mt-2 w-full accent-[#7c5cff]"
        />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="بازهٔ سنی">
          <input className="field" value={seg.ageRange} onChange={(e) => set({ ageRange: e.target.value })} placeholder="۲۰ تا ۳۵" />
        </Field>
        <Field label="سطح مهارت">
          <select className="field" value={seg.skill} onChange={(e) => set({ skill: e.target.value as AudienceSegment["skill"] })}>
            {SKILL_LEVELS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fa}
              </option>
            ))}
          </select>
        </Field>
        <Field label="ریتم نشست">
          <input className="field" value={seg.sessions} onChange={(e) => set({ sessions: e.target.value })} placeholder="۱۵ دقیقه، چند بار در روز" />
        </Field>
        <Field label="رفتار هزینه">
          <input className="field" value={seg.spend} onChange={(e) => set({ spend: e.target.value })} placeholder="پرمیوم / خرده‌خرید" />
        </Field>
      </div>
      <div className="mt-3">
        <Field label="پلتفرم‌ها">
          <div className="flex flex-wrap gap-2 rounded-xl border border-arcade/25 bg-[#06091a]/80 p-2">
            {PLATFORMS.map((pl) => {
              const on = seg.platforms.includes(pl);
              return (
                <button
                  key={pl}
                  className={`chip ${on ? "chip-on" : ""}`}
                  onClick={() => set({ platforms: on ? seg.platforms.filter((x) => x !== pl) : [...seg.platforms, pl] })}
                >
                  {PLATFORM_LABELS[pl]}
                </button>
              );
            })}
          </div>
        </Field>
      </div>
      <div className="mt-3">
        <Field label="انگیزه‌های بازی‌کردن">
          <TagInput value={seg.motivations} onChange={(motivations) => set({ motivations })} suggestions={MOTIVATIONS} placeholder="انگیزه + Enter" />
        </Field>
      </div>
      <div className="mt-3">
        <Field label="دیتای خودتان (پلی‌تست، نظرسنجی، دیسکورد، توییچ...)" hint="این همان بخشی است که دادهٔ واقعی شما را به تحلیل اضافه می‌کند.">
          <textarea className="field min-h-24" value={seg.notes} onChange={(e) => set({ notes: e.target.value })} />
        </Field>
      </div>
      <Field label="منبع داده">
        <input className="field mt-3" value={seg.evidence ?? ""} onChange={(e) => set({ evidence: e.target.value })} placeholder="مثلاً: نظرسنجی ۲۰۰ نفره، ژوئن" />
      </Field>
    </Panel>
  );
}

export default function Audience() {
  const { state, dispatch, toast } = useStore();
  const { audience, project, llm } = state;
  const [ai, setAi] = useState<AiAudienceResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const total = useMemo(() => audience.reduce((s, x) => s + x.share, 0), [audience]);
  const prompt = useMemo(() => {
    const { system, user } = buildPrompt({ task: "audience", project, audience });
    return `${system}\n\n---\n\n${user}`;
  }, [project, audience]);

  const run = async () => {
    setLoading(true);
    setErr("");
    try {
      const r = await aiAudienceInsight(llm, project, audience);
      setAi(r);
      toast("تحلیل مخاطب آماده شد", "win");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "خطای نامشخص");
    } finally {
      setLoading(false);
    }
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      toast("پرامپت کپی شد", "win");
    } catch {
      toast("کپی ناموفق بود", "warn");
    }
  };

  return (
    <div className="space-y-5">
      <Panel className="holo p-5">
        <SectionTitle
          icon={<span>👥</span>}
          title="مخاطب هدف و داده‌های شما"
          subtitle="قطعه‌های مخاطب را تعریف کنید؛ موتور تحلیل لنزها با همین داده‌ها می‌سنجد که آیا طراحی‌تان با خواستهٔ مخاطب می‌خواند."
          right={
            <div className="flex flex-wrap gap-2">
              <Btn variant="ghost" onClick={copyPrompt}>
                📋 کپی پرامپت
              </Btn>
              <Btn variant="primary" onClick={run} disabled={loading}>
                {loading ? "…در حال تحلیل" : "🤖 تحلیل با هوش مصنوعی"}
              </Btn>
            </div>
          }
        />
        <div className="flex items-center gap-3">
          <Bar value={Math.min(100, total)} />
          <span className={`mono shrink-0 text-xs ${total === 100 ? "text-emerald-300" : "text-amber-300"}`}>
            مجموع سهم‌ها: {total}٪
          </span>
        </div>
        {total !== 100 && (
          <p className="mt-2 text-[11px] leading-6 text-slate-400">
            بهتر است مجموع سهم‌ها ۱۰۰٪ شود؛ تحلیل دقیق‌تر می‌شود (الزام نیست).
          </p>
        )}
        {err && <div className="mt-3 rounded-xl border border-rose-400/40 bg-rose-400/10 p-3 text-xs text-rose-200">{err}</div>}
      </Panel>

      {ai && (
        <Panel className="rise p-5">
          <SectionTitle icon={<span>🤖</span>} title="تحلیل مدل از دادهٔ مخاطب" />
          {ai.summary && <p className="text-sm leading-7 text-slate-200">{ai.summary}</p>}
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {(ai.segments ?? []).map((s, i) => (
              <div
                key={i}
                className={`rounded-xl border p-3 ${
                  RISK_CLS[String(s.risk ?? "mid").toLowerCase()] ?? RISK_CLS.mid
                }`}
              >
                <div className="flex items-center justify-between">
                  <b className="text-sm">{s.name}</b>
                  <span className="mono text-[11px]">ریسک: {s.risk}</span>
                </div>
                {s.fit && <p className="mt-1 text-xs leading-6 opacity-90">✅ {s.fit}</p>}
                {s.because && <p className="mt-1 text-xs leading-6 opacity-90">⚠️ {s.because}</p>}
              </div>
            ))}
          </div>
          {[
            { title: "تناقض‌ها", items: ai.contradictions ?? [], icon: "⚔️" },
            { title: "پرسش‌های پلی‌تست", items: ai.testQuestions ?? [], icon: "🎤" },
            { title: "داده‌های لازم", items: ai.dataGaps ?? [], icon: "📊" },
          ]
            .filter((g) => g.items.length)
            .map((g) => (
              <div key={g.title} className="mt-4">
                <h3 className="text-sm font-bold text-white">
                  {g.icon} {g.title}
                </h3>
                <ul className="mt-2 space-y-1.5">
                  {g.items.map((it, i) => (
                    <li key={i} className="rounded-lg border border-white/8 bg-white/2 p-2 text-xs leading-6 text-slate-300">
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </Panel>
      )}

      <div className="flex justify-between">
        <h2 className="text-lg font-extrabold text-white">🧩 قطعه‌های مخاطب ({audience.length})</h2>
        <Btn variant="neon" onClick={() => dispatch({ t: "setAudience", v: [...audience, newSegment()] })}>
          + قطعهٔ جدید
        </Btn>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {audience.map((s) => (
          <SegmentCard key={s.id} seg={s} />
        ))}
      </div>
      {!audience.length && <Empty icon="👥" text="هیچ قطعه‌ای تعریف نشده؛ یکی بسازید یا دادهٔ پیش‌فرض را بازگردانید." />}
    </div>
  );
}
