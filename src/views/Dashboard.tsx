import { useMemo } from "react";
import { useStore } from "@/store";
import { Bar, Btn, Empty, Panel, ScoreRing, SectionTitle, Stat, VerdictBadge } from "@/components/ui";
import { nextLenses, overallHealth } from "@/engine/lensEngine";
import { CATEGORY_MAP } from "@/data/lensCategories";
import { PERSPECTIVE_MAP, PERSPECTIVES } from "@/data/perspectives";

const FIELD_GROUPS: { key: string; weight: number }[] = [
  { key: "title", weight: 1 },
  { key: "logline", weight: 2 },
  { key: "genre", weight: 1.5 },
  { key: "platforms", weight: 1 },
  { key: "coreLoop", weight: 3 },
  { key: "mechanics", weight: 3 },
  { key: "story", weight: 1.5 },
  { key: "aesthetics", weight: 1.5 },
  { key: "technology", weight: 1 },
  { key: "usp", weight: 3 },
  { key: "references", weight: 1 },
  { key: "targetAge", weight: 1 },
  { key: "businessModel", weight: 1 },
  { key: "risks", weight: 1 },
  { key: "tags", weight: 1 },
];

export function projectCompletion(p: Record<string, unknown>) {
  let got = 0;
  let max = 0;
  for (const f of FIELD_GROUPS) {
    max += f.weight;
    const v = p[f.key];
    const filled = Array.isArray(v) ? v.length > 0 : typeof v === "number" ? v > 0 : Boolean(String(v ?? "").trim());
    if (filled) got += f.weight;
  }
  return Math.round((got / max) * 100);
}

const LEVELS = [
  { at: 0, name: "تازه‌وارد", icon: "🐣" },
  { at: 25, name: "طراحِ در حال یادگیری", icon: "🕹️" },
  { at: 50, name: "طراحِ جدی", icon: "🎮" },
  { at: 75, name: "طراحِ حرفه‌ای", icon: "🛠️" },
  { at: 92, name: "استادِ لنزها", icon: "🏆" },
];

export function levelOf(xp: number) {
  return [...LEVELS].reverse().find((l) => xp >= l.at) ?? LEVELS[0];
}

export default function Dashboard({ go }: { go: (tab: string) => void }) {
  const { state, lenses } = useStore();
  const { project, audience, analyses, ui } = state;
  const xp = projectCompletion(project as unknown as Record<string, unknown>);
  const lvl = levelOf(xp);
  const health = useMemo(() => overallHealth(analyses), [analyses]);
  const suggestions = useMemo(() => nextLenses(lenses, project, analyses, 5), [lenses, project, analyses]);
  const persp = PERSPECTIVE_MAP[ui.perspective] ?? PERSPECTIVES[0];

  const byCat = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of analyses) {
      const l = lenses.find((x) => x.n === a.lensId);
      if (l) m.set(l.cat, (m.get(l.cat) ?? 0) + 1);
    }
    return m;
  }, [analyses, lenses]);

  return (
    <div className="space-y-6">
      {/* hero */}
      <Panel className="holo relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-arcade/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -right-10 h-56 w-56 rounded-full bg-neon/15 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="min-w-64 flex-1">
            <div className="mono text-xs tracking-widest text-neon">LENS WORKSHOP · GAME DESIGN TOOLKIT</div>
            <h1 className="title-glow mt-2 text-3xl font-black leading-tight text-white sm:text-4xl">
              {project.title || "بازی بی‌نام"}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-7 text-slate-300">
              {project.logline || "هنوز توضیح یک‌خطی برای بازی‌تان ننوشته‌اید — از بخش «پروفایل بازی» شروع کنید."}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {project.genre.slice(0, 4).map((g) => (
                <span key={g} className="chip chip-on">
                  {g}
                </span>
              ))}
              {project.stage && (
                <span className="chip">
                  {
                    {
                      idea: "💭 ایده",
                      prototype: "🧪 پروتوتایپ",
                      "vertical-slice": "🍰 اسلایس عمودی",
                      production: "🏭 تولید",
                      released: "🚀 منتشرشده",
                    }[project.stage]
                  }
                </span>
              )}
              <span className="chip">
                {persp.emoji} زاویهٔ فعال: {persp.fa}
              </span>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Btn variant="primary" onClick={() => go("project")}>
                ✍️ تعریف بازی
              </Btn>
              <Btn variant="neon" onClick={() => go("lenses")}>
                🃏 کارت‌های ۱۰۰ لنز
              </Btn>
              <Btn onClick={() => go("workshop")}>🔬 کارگاه تحلیل</Btn>
              <Btn variant="ghost" onClick={() => go("mda")}>🧪 استودیو MDA</Btn>
            </div>
          </div>
          <div className="w-56 shrink-0 text-center">
            <ScoreRing value={xp} size={110} label="پروفایل" />
            <div className="mt-3 text-sm font-bold text-white">
              {lvl.icon} {lvl.name}
            </div>
            <div className="mono mt-1 text-[11px] text-slate-400">
              {analyses.length} تحلیل ثبت‌شده از {lenses.length} لنز
            </div>
          </div>
        </div>
      </Panel>

      {/* stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat icon="🃏" value={`${analyses.length}/${lenses.length}`} label="لنزهای بررسی‌شده" />
        <Stat icon="💪" value={health.powers} label="قوت‌های شناسایی‌شده" />
        <Stat icon="🔥" value={health.risks} label="ریسک‌های باز" />
        <Stat icon="👥" value={audience.length} label="قطعه‌های مخاطب" />
        <Stat icon="🧪" value={state.mdaDocs.length} label="سند MDA ساخته‌شده" />
      </div>

      {/* health + perspectives */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="p-5 lg:col-span-2">
          <SectionTitle
            icon={<span>🗺️</span>}
            title="پوشش فصل‌های کتاب"
            subtitle="هر دسته نشان می‌دهد چند لنز از آن فصل را روی ایدهٔ خود بررسی کرده‌اید."
          />
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.values(CATEGORY_MAP).map((c) => {
              const total = lenses.filter((l) => l.cat === c.id).length;
              const done = byCat.get(c.id) ?? 0;
              const pct = total ? Math.round((done / total) * 100) : 0;
              return (
                <div key={c.id} className="rounded-xl border border-white/8 bg-white/2 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200">
                      {c.emoji} {c.fa}
                    </span>
                    <span className="mono text-slate-400">
                      {done}/{total}
                    </span>
                  </div>
                  <Bar value={pct} className="mt-2" />
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel className="p-5">
          <SectionTitle icon={<span>🎯</span>} title="زاویهٔ نگاه فعال" subtitle="مدل از این زاویه به ایدهٔ شما نگاه می‌کند." />
          <div className={`rounded-xl border border-white/10 bg-gradient-to-br ${persp.color} p-4`}>
            <div className="text-lg font-black text-white">
              {persp.emoji} {persp.fa}
            </div>
            <p className="mt-1 text-xs leading-6 text-slate-200/90">{persp.tone}</p>
            <Bar value={Math.round((persp.bias + 1) * 50)} className="mt-3" />
            <div className="mono mt-1 flex justify-between text-[10px] text-slate-300">
              <span>بدبین</span>
              <span>خوشبین</span>
            </div>
          </div>
          <Btn className="mt-3 w-full" variant="ghost" onClick={() => go("workshop")}>
            تغییر زاویه در کارگاه
          </Btn>
        </Panel>
      </div>

      {/* next lenses */}
      <Panel className="p-5">
        <SectionTitle
          icon={<span>⚡</span>}
          title="پنج لنز بعدی که باید سراغشان بروید"
          subtitle="بر اساس دادهٔ غایب پروفایل و فصل‌هایی که هنوز بررسی نکرده‌اید."
          right={<Btn variant="ghost" onClick={() => go("lenses")}>همهٔ لنزها</Btn>}
        />
        {suggestions.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {suggestions.map((l) => (
              <button
                key={l.n}
                onClick={() => go(`workshop:${l.n}`)}
                className="panel panel-hover holo rise p-4 text-right"
              >
                <div className="flex items-center justify-between">
                  <span className="mono text-[11px] text-neon">لنز {l.n}</span>
                  <span className={`rounded-full bg-gradient-to-r ${CATEGORY_MAP[l.cat]?.color} px-2 py-0.5 text-[10px]`}>
                    {CATEGORY_MAP[l.cat]?.fa}
                  </span>
                </div>
                <div className="mt-2 font-bold text-white">{l.fa}</div>
                <div className="mono text-[10px] text-slate-500">{l.en}</div>
                <p className="mt-2 line-clamp-3 text-xs leading-6 text-slate-400">{l.desc}</p>
              </button>
            ))}
          </div>
        ) : (
          <Empty icon="🏆" text="همهٔ لنزها را بررسی کرده‌اید. از بخش «گزارش» خروجی بگیرید و به تصمیم‌گیری برسید." />
        )}
      </Panel>

      {/* recent */}
      {analyses.length > 0 && (
        <Panel className="p-5">
          <SectionTitle icon={<span>📜</span>} title="آخرین تحلیل‌ها" />
          <div className="space-y-2">
            {[...analyses]
              .sort((a, b) => b.createdAt - a.createdAt)
              .slice(0, 6)
              .map((a) => {
                const l = lenses.find((x) => x.n === a.lensId);
                const p = PERSPECTIVE_MAP[a.perspectiveId];
                return (
                  <button
                    key={a.id}
                    onClick={() => go(`workshop:${a.lensId}`)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/2 p-3 text-right transition hover:border-arcade/50"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">
                        {l?.fa ?? `لنز ${a.lensId}`} <span className="text-slate-500">· {p?.fa}</span>
                      </div>
                      <div className="truncate text-xs text-slate-400">{a.headline}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="mono text-[10px] text-slate-500">{a.mode === "ai" ? "🤖 AI" : "⚙️ موتور"}</span>
                      <VerdictBadge v={a.verdict} score={a.score} />
                    </div>
                  </button>
                );
              })}
          </div>
        </Panel>
      )}
    </div>
  );
}
