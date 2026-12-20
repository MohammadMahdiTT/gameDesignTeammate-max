import { useMemo, useState } from "react";
import { useStore } from "@/store";
import { Bar, Btn, Panel, SectionTitle, VerdictBadge } from "@/components/ui";
import { LENS_CATEGORIES, CATEGORY_MAP } from "@/data/lensCategories";
import type { Lens } from "@/types";

export default function LensDeck({ go }: { go: (t: string) => void }) {
  const { state, lenses } = useStore();
  const { analyses, ui } = state;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [status, setStatus] = useState<"all" | "done" | "todo" | "risk" | "power">("all");

  const lastByLens = useMemo(() => {
    const m = new Map<number, { verdict: string; score: number; count: number }>();
    for (const a of analyses) {
      const cur = m.get(a.lensId);
      m.set(a.lensId, {
        verdict: a.verdict,
        score: a.score,
        count: (cur?.count ?? 0) + 1,
      });
    }
    return m;
  }, [analyses]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return lenses.filter((l) => {
      if (cat !== "all" && l.cat !== cat) return false;
      const st = lastByLens.get(l.n);
      if (status === "done" && !st) return false;
      if (status === "todo" && st) return false;
      if (status === "risk" && st?.verdict !== "risk") return false;
      if (status === "power" && st?.verdict !== "power") return false;
      if (!term) return true;
      return (
        l.fa.toLowerCase().includes(term) ||
        l.en.toLowerCase().includes(term) ||
        l.desc.toLowerCase().includes(term) ||
        String(l.n) === term ||
        l.tags.some((t) => t.toLowerCase().includes(term)) ||
        l.q.some((x) => x.toLowerCase().includes(term))
      );
    });
  }, [lenses, q, cat, status, lastByLens]);

  const doneCount = lastByLens.size;

  const randomLens = () => {
    const l = lenses[Math.floor(Math.random() * lenses.length)];
    go(`workshop:${l.n}`);
  };

  return (
    <div className="space-y-5">
      <Panel className="holo p-5">
        <SectionTitle
          icon={<span>🃏</span>}
          title="کارت‌های لنز"
          subtitle={`${lenses.length} لنز از کتاب The Art of Game Design — روی هر کارت برای ورود به کارگاه تحلیل کلیک کنید.`}
          right={
            <Btn variant="neon" onClick={randomLens}>
              <span className="dice-spin">🎲</span> لنز تصادفی
            </Btn>
          }
        />
        <div className="flex items-center gap-3">
          <Bar value={(doneCount / lenses.length) * 100} />
          <span className="mono shrink-0 text-xs text-slate-300">
            {doneCount}/{lenses.length} بررسی‌شده
          </span>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          <input
            className="field"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جست‌وجو: نام لنز، شماره، موضوع یا کلیدواژه… مثلاً «پاداش»"
          />
          <div className="flex flex-wrap gap-1.5">
            <button className={`chip ${cat === "all" ? "chip-on" : ""}`} onClick={() => setCat("all")}>
              همهٔ فصل‌ها
            </button>
            {LENS_CATEGORIES.map((c) => (
              <button key={c.id} className={`chip ${cat === c.id ? "chip-on" : ""}`} onClick={() => setCat(c.id)}>
                {c.emoji} {c.fa}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", "همه"],
                ["todo", "بررسی‌نشده"],
                ["done", "بررسی‌شده"],
                ["power", "💪 قوت"],
                ["risk", "🔥 ریسک"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} className={`chip ${status === id ? "chip-on" : ""}`} onClick={() => setStatus(id)}>
                {label}
              </button>
            ))}
            {ui.showExtras && <span className="mono self-center text-[10px] text-slate-500">{filtered.length} نتیجه</span>}
          </div>
        </div>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((l: Lens) => {
          const st = lastByLens.get(l.n);
          const c = CATEGORY_MAP[l.cat];
          return (
            <button
              key={l.n}
              onClick={() => go(`workshop:${l.n}`)}
              className={`panel panel-hover holo rise relative flex flex-col p-4 text-right ring-1 ${c?.ring ?? ""}`}
            >
              <div className={`pointer-events-none absolute inset-0 rounded-[1.25rem] bg-gradient-to-br ${c?.color ?? ""} opacity-40`} />
              <div className="relative flex items-center justify-between">
                <span className="mono text-[11px] font-bold text-neon">#{String(l.n).padStart(3, "0")}</span>
                {st ? (
                  <VerdictBadge v={st.verdict as never} score={st.score} />
                ) : (
                  <span className="rounded-full border border-white/12 px-2 py-0.5 text-[10px] text-slate-500">
                    {c?.emoji} {c?.fa}
                  </span>
                )}
              </div>
              <div className="relative mt-2 text-sm font-bold leading-6 text-white">{l.fa}</div>
              <div className="mono relative text-[10px] leading-4 text-slate-400">{l.en.replace("The Lens of ", "")}</div>
              <p className="relative mt-2 line-clamp-4 flex-1 text-[11px] leading-6 text-slate-300/90">{l.desc}</p>
              <div className="relative mt-3 flex items-center justify-between">
                <span className="mono text-[9px] text-slate-500">{l.q.length} پرسش</span>
                {st && st.count > 1 && (
                  <span className="mono text-[9px] text-plasma">{st.count} زاویه</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
