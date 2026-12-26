import { useEffect, useState } from "react";
import { StoreProvider, useStore } from "@/store";
import Dashboard, { projectCompletion, levelOf } from "@/views/Dashboard";
import GameProfile from "@/views/GameProfile";
import SimilarGames from "@/views/SimilarGames";
import Audience from "@/views/Audience";
import LensDeck from "@/views/LensDeck";
import LensWorkshop from "@/views/LensWorkshop";
import Report from "@/views/Report";
import Settings from "@/views/Settings";
import Guide from "@/views/Guide";
import MDAStudio from "@/views/MDAStudio";
import Typography from "@/views/Typography";
import { bootFonts } from "@/engine/fonts";
import { cn } from "@/components/ui";

const NAV = [
  { id: "dashboard", label: "داشبورد", icon: "🏠" },
  { id: "project", label: "پروفایل بازی", icon: "🧬" },
  { id: "similar", label: "بازی‌های مشابه", icon: "🧭" },
  { id: "audience", label: "مخاطبان", icon: "👥" },
  { id: "lenses", label: "۱۰۰ لنز", icon: "🃏" },
  { id: "workshop", label: "کارگاه تحلیل", icon: "🔬" },
  { id: "mda", label: "استودیو MDA", icon: "🧪" },
  { id: "report", label: "گزارش", icon: "📊" },
  { id: "guide", label: "راهنما", icon: "📘" },
  { id: "typography", label: "فونت‌ها", icon: "🔤" },
  { id: "settings", label: "تنظیمات", icon: "⚙️" },
];

function Shell() {
  const { state, dispatch, toasts } = useStore();
  const [route, setRoute] = useState(state.ui.activeTab || "dashboard");

  useEffect(() => {
    bootFonts(state.fonts).catch(() => {});
    // یک‌بار
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (route !== state.ui.activeTab) dispatch({ t: "setUI", v: { activeTab: route } });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [route]);

  const [tab, param] = route.split(":");
  const lensN = param ? Number(param) : null;
  const xp = projectCompletion(state.project as unknown as Record<string, unknown>);
  const lvl = levelOf(xp);

  const go = (t: string) => setRoute(t);

  const view = () => {
    switch (tab) {
      case "project":
        return <GameProfile go={go} />;
      case "similar":
        return <SimilarGames />;
      case "audience":
        return <Audience />;
      case "lenses":
        return <LensDeck go={go} />;
      case "workshop":
        return <LensWorkshop lensN={lensN ?? state.ui.lastLens} go={go} />;
      case "mda":
        return <MDAStudio go={go} />;
      case "typography":
        return <Typography />;
      case "report":
        return <Report />;
      case "guide":
        return <Guide />;
      case "settings":
        return <Settings />;
      default:
        return <Dashboard go={go} />;
    }
  };

  return (
    <div className="relative min-h-screen">
      <div className="arcade-bg" />
      <div className="scanlines" />

      <div className="relative z-10 mx-auto max-w-7xl px-3 pb-24 pt-4 sm:px-5">
        {/* header */}
        <header className="panel holo mb-4 flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4">
          <button className="flex items-center gap-3 text-right" onClick={() => go("dashboard")}>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-arcade to-plasma text-xl shadow-lg shadow-arcade/30">
              🎲
            </span>
            <span>
              <span className="title-glow block text-base font-black leading-5 text-white sm:text-lg">
                کارگاه لنزها
              </span>
              <span className="mono block text-[10px] tracking-widest text-neon">BOOK OF LENSES · DESIGN TOOL</span>
            </span>
          </button>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-2 sm:flex">
              <span className="text-lg">{lvl.icon}</span>
              <div className="leading-none">
                <div className="mono text-xs font-bold text-white">{xp}٪</div>
                <div className="text-[9px] text-slate-400">{lvl.name}</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl border border-neon/25 bg-neon/8 px-3 py-2">
              <span className="text-sm">{state.llm.apiKey ? "🤖" : "⚙️"}</span>
              <span className="mono text-[10px] text-teal-100">
                {state.llm.apiKey ? "مدل متصل" : "موتور داخلی"}
              </span>
            </div>
          </div>
        </header>

        {/* nav */}
        <nav className="scroll-thin mb-5 flex gap-1.5 overflow-x-auto pb-1">
          {NAV.map((n) => {
            const active = n.id === tab || (n.id === "workshop" && tab === "workshop");
            return (
              <button
                key={n.id}
                onClick={() => go(n.id === "workshop" && !lensN ? `workshop:${state.ui.lastLens ?? 1}` : n.id)}
                className={cn(
                  "shrink-0 rounded-xl border px-3 py-2 text-xs font-bold transition",
                  active
                    ? "border-arcade/70 bg-gradient-to-br from-arcade/35 to-plasma/20 text-white shadow-lg shadow-arcade/20"
                    : "border-white/10 bg-white/3 text-slate-300 hover:border-arcade/40 hover:text-white",
                )}
              >
                <span className="ml-1">{n.icon}</span>
                {n.label}
              </button>
            );
          })}
        </nav>

        <main className="rise">{view()}</main>

        <footer className="mt-10 text-center text-[10px] leading-6 text-slate-600">
          ساخته‌شده برای طراحان بازی · بر پایهٔ ۱۰۰ لنز کتاب The Art of Game Design نوشتهٔ Jesse Schell
          <br />
          بدون بک‌اند، بدون دیتابیس، بدون ردیابی — همهٔ دادهٔ شما در مرورگر خودتان
        </footer>
      </div>

      {/* toasts */}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-50 flex w-[92%] max-w-md -translate-x-1/2 flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "rise pointer-events-auto rounded-xl border px-4 py-3 text-xs font-bold shadow-2xl backdrop-blur",
              t.kind === "win"
                ? "border-neon/50 bg-emerald-400/15 text-teal-100"
                : t.kind === "warn"
                  ? "border-gold/50 bg-amber-400/15 text-amber-100"
                  : "border-arcade/50 bg-violet-500/20 text-violet-100",
            )}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
