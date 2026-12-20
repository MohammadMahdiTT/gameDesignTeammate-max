import { useMemo, useState } from "react";
import { useStore } from "@/store";
import { Bar, Btn, Empty, Panel, ScoreRing, SectionTitle, Stat, VerdictBadge } from "@/components/ui";
import { CATEGORY_MAP, LENS_CATEGORIES } from "@/data/lensCategories";
import { PERSPECTIVE_MAP } from "@/data/perspectives";
import { overallHealth } from "@/engine/lensEngine";
import { aiReport, type AiReportResult } from "@/engine/aiTasks";
import { projectCompletion } from "./Dashboard";
import { findSimilarGames } from "@/engine/similarity";

export default function Report() {
  const { state, lenses, toast } = useStore();
  const { project, audience, analyses } = state;
  const [ai, setAi] = useState<AiReportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const health = useMemo(() => overallHealth(analyses), [analyses]);
  const xp = projectCompletion(project as unknown as Record<string, unknown>);
  const similar = useMemo(() => findSimilarGames(project, 5), [project]);

  const lastByLens = useMemo(() => {
    const m = new Map<number, (typeof analyses)[number]>();
    for (const a of [...analyses].sort((a, b) => a.createdAt - b.createdAt)) m.set(a.lensId, a);
    return m;
  }, [analyses]);

  const risks = [...lastByLens.values()].filter((a) => a.verdict === "risk").sort((a, b) => a.score - b.score);
  const powers = [...lastByLens.values()].filter((a) => a.verdict === "power").sort((a, b) => b.score - a.score);
  const lensOf = (n: number) => lenses.find((l) => l.n === n);

  const runAi = async () => {
    setLoading(true);
    setErr("");
    try {
      const r = await aiReport(state.llm, project, audience);
      setAi(r);
      toast("گزارش مدل آماده شد", "win");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "خطای نامشخص");
    } finally {
      setLoading(false);
    }
  };

  const markdown = useMemo(() => {
    const L = [""];
    const push = (s = "") => L.push(s);
    push(`# گزارش طراحی — ${project.title || "بازی بی‌نام"}`);
    push();
    push(`> ${project.logline || "بدون لوگ‌لاین"}`);
    push();
    push(`- ژانر: ${project.genre.join("، ") || "—"}`);
    push(`- پلتفرم: ${project.platforms.join("، ") || "—"}`);
    push(`- مرحله: ${project.stage} | تیم: ${project.teamSize} نفر | ${project.scopeMonths} ماه`);
    push(`- امضای بازی: ${project.usp || "—"}`);
    push();
    push(`## سلامت کلی: ${health.score}/۱۰۰ · ${health.covered} لنز بررسی‌شده · ${health.risks} ریسک`);
    push();
    push("## مخاطب");
    for (const s of audience)
      push(`- **${s.name}** (${s.share}٪) — ${s.ageRange} — انگیزه: ${s.motivations.join("، ")} — ${s.notes || "—"}`);
    push();
    push("## بازی‌های مشابه");
    for (const g of similar) push(`- **${g.title}** (${g.score}٪): ${g.takeaway}`);
    push();
    push("## لنزهای ریسکی");
    if (!risks.length) push("- —");
    for (const a of risks) push(`- لنز ${a.lensId} (${lensOf(a.lensId)?.fa}): ${a.headline} — نمره ${a.score}`);
    push();
    push("## لنزهای قوت");
    if (!powers.length) push("- —");
    for (const a of powers) push(`- لنز ${a.lensId} (${lensOf(a.lensId)?.fa}): ${a.headline}`);
    push();
    push("## جدول کامل ۱۰۰ لنز");
    push();
    push("| # | لنز | زاویه | نتیجه | نمره | یادداشت |");
    push("|---|-----|-------|-------|------|---------|");
    for (const l of lenses) {
      const a = lastByLens.get(l.n);
      push(
        `| ${l.n} | ${l.fa} | ${a ? (PERSPECTIVE_MAP[a.perspectiveId]?.fa ?? "—") : "—"} | ${
          a ? a.verdict : "بررسی‌نشده"
        } | ${a ? a.score : "—"} | ${(a?.notes ?? "").replace(/\|/g, "/").slice(0, 120)} |`,
      );
    }
    push();
    push(`_ساخته‌شده با کارگاه لنزها · ${new Date().toLocaleDateString("fa-IR")}_`);
    return L.join("\n");
  }, [project, audience, analyses, health, risks, powers, similar, lenses, lastByLens]);

  const download = (name: string, content: string, type = "text/markdown;charset=utf-8") => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    toast(`«${name}» دانلود شد`, "win");
  };

  return (
    <div className="space-y-5">
      <Panel className="holo p-5">
        <SectionTitle
          icon={<span>📊</span>}
          title="گزارش طراحی"
          subtitle="وضعیت کلی بازی شما از دید ۱۰۰ لنز، با قابلیت خروجی Markdown و JSON."
          right={
            <div className="flex flex-wrap gap-2">
              <Btn variant="ghost" onClick={() => download(`گزارش-${project.title || "بازی"}.md`, markdown)}>
                ⬇️ خروجی Markdown
              </Btn>
              <Btn
                variant="ghost"
                onClick={() => download("lens-workshop.json", JSON.stringify(state, null, 2), "application/json")}
              >
                ⬇️ خروجی JSON
              </Btn>
              <Btn variant="primary" onClick={runAi} disabled={loading}>
                {loading ? "…در حال نوشتن" : "🤖 گزارش هوشمند"}
              </Btn>
            </div>
          }
        />
        <div className="flex flex-wrap items-center gap-6">
          <ScoreRing value={health.score} size={96} label="سلامت" />
          <ScoreRing value={xp} size={96} label="پروفایل" />
          <div className="min-w-48 flex-1">
            <Bar value={(health.covered / lenses.length) * 100} />
            <p className="mono mt-2 text-xs text-slate-400">
              {health.covered} از {lenses.length} لنز بررسی‌شده · {health.powers} قوت · {health.risks} ریسک ·{" "}
              {health.watches} بازبینی
            </p>
          </div>
        </div>
        {err && <div className="mt-3 rounded-xl border border-rose-400/40 bg-rose-400/10 p-3 text-xs text-rose-200">{err}</div>}
      </Panel>

      {ai && (
        <Panel className="rise p-5">
          <SectionTitle icon={<span>🤖</span>} title="گزارش مدل زبانی" />
          {ai.oneLiner && (
            <div className="rounded-xl border border-gold/30 bg-gold/10 p-3 text-sm leading-7 text-amber-100">
              <b>پچ پیشنهادی: </b>
              {ai.oneLiner}
            </div>
          )}
          {ai.summary && <p className="mt-3 text-sm leading-8 text-slate-200">{ai.summary}</p>}
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {[
              { t: "قوت‌ها", items: ai.strengths ?? [], cls: "text-emerald-200", icon: "💪" },
              { t: "ریسک‌ها", items: ai.risks ?? [], cls: "text-rose-200", icon: "🔥" },
              { t: "اطلاعات غایب", items: ai.missingData ?? [], cls: "text-amber-200", icon: "🕳️" },
              { t: "لنزهای بعدی", items: ai.lensNext ?? [], cls: "text-violet-200", icon: "🃏" },
            ].map((b) =>
              b.items.length ? (
                <div key={b.t} className="rounded-xl border border-white/8 bg-white/2 p-4">
                  <h3 className={`text-sm font-bold ${b.cls}`}>
                    {b.icon} {b.t}
                  </h3>
                  <ul className="mt-2 space-y-1.5">
                    {b.items.map((it, i) => (
                      <li key={i} className="text-xs leading-6 text-slate-300">
                        • {it}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
          </div>
          {(ai.priorities ?? []).length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-bold text-white">🎯 اولویت‌های فوری</h3>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                {ai.priorities!.map((p, i) => (
                  <div key={i} className="rounded-xl border border-neon/25 bg-neon/8 p-3">
                    <b className="text-sm text-white">{p.title}</b>
                    <p className="mt-1 text-xs leading-6 text-slate-300">{p.why}</p>
                    <p className="mt-1 text-xs leading-6 text-teal-200">↳ {p.how}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Panel>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat icon="🔥" value={risks.length} label="ریسک‌های باز" />
        <Stat icon="💪" value={powers.length} label="قوت‌های شناخته‌شده" />
        <Stat icon="🃏" value={`${lastByLens.size}/${lenses.length}`} label="پوشش لنزها" />
        <Stat icon="🪞" value={analyses.length} label="تحلیل از زوایای مختلف" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="p-5">
          <SectionTitle icon={<span>🔥</span>} title="لنزهای ریسکی (اولویت بالا)" />
          {risks.length ? (
            <div className="space-y-2">
              {risks.slice(0, 10).map((a) => (
                <div key={a.id} className="rounded-xl border border-rose-400/25 bg-rose-400/8 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-xs text-white">
                      لنز {a.lensId} · {lensOf(a.lensId)?.fa}
                    </b>
                    <VerdictBadge v={a.verdict} score={a.score} />
                  </div>
                  <p className="mt-1 text-[11px] leading-6 text-rose-100/80">{a.headline}</p>
                  {a.actions[0] && <p className="mt-1 text-[11px] leading-6 text-slate-400">↳ {a.actions[0]}</p>}
                </div>
              ))}
            </div>
          ) : (
            <Empty icon="🛡️" text="هنوز ریسکی ثبت نشده — یا هنوز لنزی تحلیل نکرده‌اید." />
          )}
        </Panel>

        <Panel className="p-5">
          <SectionTitle icon={<span>💪</span>} title="قوت‌های شما" subtitle="این‌ها را در پچ و مارکتینگ بازی‌تان به کار ببرید." />
          {powers.length ? (
            <div className="space-y-2">
              {powers.slice(0, 10).map((a) => (
                <div key={a.id} className="rounded-xl border border-emerald-400/25 bg-emerald-400/8 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-xs text-white">
                      لنز {a.lensId} · {lensOf(a.lensId)?.fa}
                    </b>
                    <VerdictBadge v={a.verdict} score={a.score} />
                  </div>
                  <p className="mt-1 text-[11px] leading-6 text-emerald-100/80">{a.headline}</p>
                </div>
              ))}
            </div>
          ) : (
            <Empty icon="🌱" text="هنوز قوتی ثبت نشده." />
          )}
        </Panel>
      </div>

      <Panel className="p-5">
        <SectionTitle icon={<span>🗺️</span>} title="نقشهٔ پوشش ۱۰۰ لنز" subtitle="خانهٔ روشن = بررسی‌شده. رنگ = نتیجه." />
        <div className="flex flex-wrap gap-1.5">
          {lenses.map((l) => {
            const a = lastByLens.get(l.n);
            const cls = !a
              ? "border-white/10 bg-white/4 text-slate-600"
              : a.verdict === "power"
                ? "border-emerald-400/50 bg-emerald-400/20 text-emerald-200"
                : a.verdict === "risk"
                  ? "border-rose-400/50 bg-rose-400/20 text-rose-200"
                  : a.verdict === "watch"
                    ? "border-amber-400/50 bg-amber-400/20 text-amber-200"
                    : "border-slate-400/40 bg-slate-400/15 text-slate-300";
            return (
              <span
                key={l.n}
                title={`${l.fa} — ${a ? `${a.verdict} (${a.score})` : "بررسی‌نشده"}`}
                className={`mono grid h-8 w-8 place-items-center rounded-lg border text-[10px] font-bold ${cls}`}
              >
                {l.n}
              </span>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-[10px] text-slate-400">
          {LENS_CATEGORIES.map((c) => (
            <span key={c.id}>
              {c.emoji} {c.fa}: {CATEGORY_MAP[c.id] ? lenses.filter((l) => l.cat === c.id).length : 0}
            </span>
          ))}
        </div>
      </Panel>
    </div>
  );
}
