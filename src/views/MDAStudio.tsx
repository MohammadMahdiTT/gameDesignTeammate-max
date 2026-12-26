import { useMemo, useState } from "react";
import { useStore } from "@/store";
import { Bar, Btn, Empty, Panel, SectionTitle, Stat } from "@/components/ui";
import { faTags, fetchSteam, localProfile, parseSteamPaste } from "@/engine/steam";
import { buildPrompt } from "@/engine/prompt";
import { generateMda, generateMdaWithAI, mdaToMarkdown } from "@/engine/mda";
import { GAME_DB } from "@/data/games";
import type { MdaDoc, SteamProfile } from "@/types";

type Lane = "steam" | "paste" | "local";

const LANES: { id: Lane; fa: string; icon: string; hint: string }[] = [
  { id: "steam", fa: "لینک استیم", icon: "🎮", hint: "آدرس صفحهٔ فروشگاه یا App ID را بده تا نام، ژانر، برچسب کاربران و حرف‌های بازیکنان خوانده شود." },
  { id: "paste", fa: "چسباندن متن", icon: "📋", hint: "متن صفحهٔ استیم یا JSONِ appdetails را کپی کن و اینجا بچسبان. همیشه کار می‌کند، حتی آفلاین." },
  { id: "local", fa: "پایگاه داخلی", icon: "🧠", hint: "از ۹۰+ بازی شناخته‌شدهٔ داخلی انتخاب کن؛ بدون اینترنت." },
];

/* ---------------------------------- نمودار حلقهٔ اصلی ---------------------------------- */
function LoopDiagram({ doc, onPick, active }: { doc: MdaDoc; onPick: (i: number) => void; active: number }) {
  const stages = doc.loop.stages.slice(0, 6);
  const n = stages.length || 1;
  const R = 108;
  const cx = 160;
  const cy = 158;
  const pt = (i: number, radius = R) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return { x: cx + radius * Math.cos(a), y: cy + radius * Math.sin(a) };
  };
  const colors = ["#7c5cff", "#21e0c0", "#ff4d9d", "#ffc65c", "#63d4ff", "#a8ff5c"];

  return (
    <svg viewBox="0 0 320 316" className="loop-svg w-full max-w-[340px]" role="img" aria-label="نمودار حلقهٔ اصلی">
      <defs>
        <radialGradient id="loopglow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#7c5cff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#7c5cff" stopOpacity="0" />
        </radialGradient>
        <marker id="looparrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#171c2e" opacity="0.7" />
        </marker>
      </defs>
      <circle cx={cx} cy={cy} r={128} fill="url(#loopglow)" />
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="#171c2e" strokeOpacity="0.14" strokeWidth="1.5" />
      {stages.map((_, i) => {
        const a = pt(i, R);
        const b = pt((i + 1) % n, R);
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const to = { x: b.x * 0.86 + cx * 0.14, y: b.y * 0.86 + cy * 0.14 };
        return (
          <path
            key={i}
            d={`M ${a.x} ${a.y} Q ${mid.x * 1.14 - cx * 0.14} ${mid.y * 1.14 - cy * 0.14} ${to.x} ${to.y}`}
            fill="none"
            stroke="#171c2e"
            strokeOpacity="0.45"
            strokeWidth="1.6"
            markerEnd="url(#looparrow)"
          />
        );
      })}
      <circle className="loop-pulse" cx={cx} cy={cy} r="52" fill="none" stroke="#21e0c0" strokeWidth="1.2" strokeDasharray="4 6" />
      <text x={cx} y={cy - 8} textAnchor="middle" fontSize="11" fontWeight="700" fill="#6a7390" style={{ fontFamily: "var(--font-latin)", letterSpacing: "0.16em" }}>
        CORE LOOP
      </text>
      <text x={cx} y={cy + 16} textAnchor="middle" fontSize="15" fontWeight="700" fill="#171c2e" style={{ fontFamily: "var(--font-display)" }}>
        {stages.length} مرحله
      </text>
      <text x={cx} y={cy + 34} textAnchor="middle" fontSize="10.5" fill="#5b6379">
        {doc.loop.cycle.split("؛")[0]}
      </text>
      {stages.map((s, i) => {
        const p = pt(i);
        const isOn = active === i;
        return (
          <g key={i} className="loop-node" onClick={() => onPick(i)}>
            <circle cx={p.x} cy={p.y} r={isOn ? 21 : 17} fill={isOn ? colors[i % colors.length] : "#fdfdfb"} stroke={colors[i % colors.length]} strokeWidth="2.5" />
            <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize="13" fontWeight="800" fill={isOn ? "#fff" : "#171c2e"} style={{ fontFamily: "var(--font-latin)" }}>
              {i + 1}
            </text>
            <text
              x={cx + (p.x - cx) * 1.42}
              y={cy + (p.y - cy) * 1.42 + 4}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight={isOn ? 700 : 500}
              fill={isOn ? "#10152a" : "#4b5470"}
            >
              {s.t.length > 16 ? s.t.slice(0, 15) + "…" : s.t}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ---------------------------------- ردیف آیتم سند ---------------------------------- */
function DocItem({ text, origin, label, note, i }: { text: string; origin: string; label?: string; note?: string; i: number }) {
  return (
    <div className={`doc-item ${origin === "creative" ? "is-creative" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="flex-1 font-medium text-[#10152a]">
          <span className="latin me-1 text-[0.8em] text-[#6a7390]">{String(i + 1).padStart(2, "0")}</span>
          {text}
        </p>
        <span
          className="doc-chip shrink-0"
          style={
            origin === "creative"
              ? { background: "#ffeaf3", color: "#a81f5f" }
              : { background: "#eee9ff", color: "#4a2fd6" }
          }
        >
          {origin === "creative" ? "🎨 خلاقیت" : "📐 اقتباس"}
        </span>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        {label && <span className="doc-chip" style={{ background: "#171c2e", color: "#fff" }}>{label}</span>}
        {note && <span className="doc-note">{note}</span>}
      </div>
    </div>
  );
}

export default function MDAStudio({ go }: { go: (t: string) => void }) {
  const { state, dispatch, toast } = useStore();
  const { project, audience, llm, mdaDocs } = state;

  const [lane, setLane] = useState<Lane>("steam");
  const [refInput, setRefInput] = useState("");
  const [paste, setPaste] = useState("");
  const [proxy, setProxy] = useState("");
  const [profile, setProfile] = useState<SteamProfile | null>(null);
  const [doc, setDoc] = useState<MdaDoc | null>(mdaDocs[0] ?? null);
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [ratio, setRatio] = useState(70);
  const [newTitle, setNewTitle] = useState("");
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 99999));
  const [stageIdx, setStageIdx] = useState(0);

  const counts = useMemo(() => {
    if (!doc) return { adapt: 0, creative: 0, total: 0 };
    const all = [...doc.mechanics, ...doc.dynamics, ...doc.aesthetics];
    const creative = all.filter((x) => x.origin === "creative").length;
    return { adapt: all.length - creative, creative, total: all.length };
  }, [doc]);

  const doImport = async () => {
    setBusy(true);
    setLog([]);
    try {
      if (lane === "steam") {
        const { profile: p, lanes } = await fetchSteam(refInput, proxy || undefined);
        setProfile(p);
        setLog(lanes);
        toast(`«${p.title}» از استیم خوانده شد`, "win");
      } else if (lane === "paste") {
        const p = parseSteamPaste(paste, refInput);
        setProfile(p);
        setLog([`متن پردازش شد · ${p.tags.length} برچسب · ${p.genres.length} ژانر`]);
        toast("متن استیم پردازش شد", "win");
      } else {
        const p = localProfile(refInput);
        if (!p) throw new Error("این بازی در پایگاه داخلی نیست؛ نام دیگری بنویس یا از مسیر «چسباندن متن» استفاده کن.");
        setProfile(p);
        setLog([`از پایگاه داخلی: ${p.title} (${p.tags.length} برچسب)`]);
        toast(`«${p.title}» از پایگاه داخلی`, "win");
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "خطا";
      const steps = (e as Error & { steps?: { lane: string; ok: boolean; detail?: string }[] })?.steps;
      setLog([`✗ ${msg}`, ...(steps?.map((s) => `— ${s.lane}${s.detail ? `: ${s.detail}` : ""}`) ?? [])]);
      toast("خواندن استیم بسته شد؛ مسیر «چسباندن متن» را امتحان کن", "warn");
    } finally {
      setBusy(false);
    }
  };

  const build = () => {
    if (!profile) return toast("اول بازی مرجع را وارد کن", "warn");
    const d = generateMda({ profile, newTitle, adaptRatio: ratio, seed, project, audience });
    setDoc(d);
    setStageIdx(0);
    dispatch({ t: "addMdaDoc", v: d });
    toast(`سند MDA ساخته شد · ${d.adaptRatio}٪ اقتباس / ${100 - d.adaptRatio}٪ خلاقیت`, "win");
  };

  const buildAi = async () => {
    if (!profile) return toast("اول بازی مرجع را وارد کن", "warn");
    setAiBusy(true);
    try {
      const d = await generateMdaWithAI(llm, { profile, newTitle, adaptRatio: ratio, project, audience });
      setDoc(d);
      dispatch({ t: "addMdaDoc", v: d });
      toast("سند MDA با مدل زبانی ساخته شد", "win");
    } catch (e) {
      toast(e instanceof Error ? e.message.slice(0, 120) : "خطا", "warn");
    } finally {
      setAiBusy(false);
    }
  };

  const md = doc ? mdaToMarkdown(doc, project) : "";

  const copyMd = async () => {
    try {
      await navigator.clipboard.writeText(md);
      toast("سند به‌صورت Markdown کپی شد", "win");
    } catch {
      toast("کپی ناموفق بود", "warn");
    }
  };

  /** پرامپت آماده برای وقتی که کلید API نداری: کپی کن و در هر مدل زبانی پیست کن */
  const mdaPromptText = () => {
    if (!profile) return "";
    const { system, user } = buildPrompt({ task: "mda", project, audience });
    return [
      system,
      "---",
      user,
      [
        `## بازی مرجع (استیم): ${profile.title}`,
        `- توضیح فروشگاه: ${profile.tagline || "—"}`,
        `- ژانرها: ${profile.genres.join("، ") || "—"}`,
        `- برچسب‌های کاربران: ${profile.tags.join("، ") || "—"}`,
        `- دسته‌ها: ${profile.categories.join("، ") || "—"}`,
        `- وضعیت بررسی: ${profile.reviewSummary || "—"}`,
        `- حرف بازیکنان: ${profile.reviewQuote || "—"}`,
      ].join("\n"),
      `## وظیفه`,
      `یک بازی **جدید** طراحی کن که ${ratio}٪ دی‌ان‌ای آن از «${profile.title}» باشد و ${100 - ratio}٪ خلاقیت محض (ترکیب، حذف، معکوس‌سازی، تغییر مقیاس). نام جدید${newTitle ? ` «${newTitle}»` : " را خودت پیشنهاد بده"}.`,
      `ساختار خروجی: ۰ هویت (لوگ‌لاین/تم/حس) · ۱ پنج استتیک با منشأ (اقتباس/خلاقیت) · ۲ نه داینامیک · ۳ دوازده مکانیک · ۴ حلقهٔ اصلی ۵ مرحله‌ای با زمان هر مرحله، طول چرخه، آنچه در هر چرخه رشد می‌کند و قلاب ادامه · ۵ خلأهای ۳۰٪ · ۶ ریسک‌ها · ۷ پرسش‌های باز · ۸ پروتوتایپ هفت‌روزه.`,
      "همه‌چیز فارسی، مشخص و قابل اجرا. در پایان، حلقهٔ اصلی را در یک خط بنویس: «انجام ← نتیجه ← پاداش ← ارتقا ← چالش تازه».",
    ].join("\n\n");
  };

  const copyMdaPrompt = async () => {
    if (!profile) return toast("اول بازی مرجع را وارد کن", "warn");
    try {
      await navigator.clipboard.writeText(mdaPromptText());
      toast("پرامپت MDA کپی شد — در ChatGPT / Gemini / Claude پیست کن", "win");
    } catch {
      toast("کپی ناموفق بود", "warn");
    }
  };

  const downloadMd = () => {
    if (!doc) return;
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `MDA-${doc.newTitle}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast("فایل Markdown دانلود شد", "win");
  };

  const applyLoop = () => {
    if (!doc) return;
    const loop = doc.loop.stages.map((s, i) => `${i + 1}. ${s.t} — ${s.d}`).join(" ← ");
    dispatch({ t: "patchProject", v: { coreLoop: `${doc.newTitle}: ${loop}`, usp: doc.identity.logline } });
    toast("حلقهٔ پیشنهادی در پروفایل بازی قرار گرفت", "win");
  };

  const active = doc?.loop.stages[stageIdx];

  return (
    <div className="grid items-start gap-5 print-full lg:grid-cols-[minmax(300px,360px)_1fr]">
      {/* ---------------- ریل ورودی ---------------- */}
      <aside className="no-print space-y-4 lg:sticky lg:top-4">
        <Panel className="p-4">
          <SectionTitle icon={<span>🧪</span>} title="استودیو MDA" />
          <p className="-mt-2 text-[11px] leading-6 text-slate-400">
            بازی مرجع را بده؛ مکانیک، داینامیک و استتیک یک بازی <b className="text-slate-200">جدید</b> را می‌سازد:{" "}
            <b className="text-neon">{ratio}٪</b> اقتباس از مرجع، <b className="text-plasma">{100 - ratio}٪</b> خلاقیت، و در پایان{" "}
            <b className="text-slate-200">CORE LOOP</b> پیشنهادی.
          </p>

          <div className="mt-4 flex gap-1 rounded-xl border border-white/8 bg-void/50 p-1">
            {LANES.map((l) => (
              <button
                key={l.id}
                onClick={() => setLane(l.id)}
                className={`flex-1 rounded-lg px-2 py-2 text-[10px] font-bold transition ${
                  lane === l.id ? "bg-gradient-to-br from-arcade/45 to-plasma/25 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                <span className="me-1">{l.icon}</span>
                {l.fa}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-5 text-slate-500">{LANES.find((l) => l.id === lane)?.hint}</p>

          <div className="mt-3 space-y-2">
            {lane !== "paste" && (
              <input
                className="field"
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                placeholder={lane === "steam" ? "https://store.steampowered.com/app/1245620 یا 1245620" : "نام بازی، مثلاً Hollow Knight"}
                dir={lane === "steam" ? "ltr" : "rtl"}
              />
            )}
            {lane === "paste" && (
              <>
                <input className="field" value={refInput} onChange={(e) => setRefInput(e.target.value)} placeholder="نام بازی (اختیاری)" />
                <textarea className="field min-h-32 mono text-[11px]" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="متن صفحهٔ استیم یا JSON را اینجا بچسبان…" dir="ltr" />
                <ol className="space-y-1 rounded-lg border border-white/8 bg-void/50 p-2 text-[10px] leading-5 text-slate-400">
                  <li>۱) صفحهٔ بازی را در استیم باز کن → روی صفحه Ctrl/Cmd+A سپس Ctrl/Cmd+C</li>
                  <li>۲) اینجا Ctrl/Cmd+V کن — برچسب‌ها، ژانرها و توضیح خودش استخراج می‌شود</li>
                  <li>
                    ۳) یا این آدرس را در مرورگر باز کن و خروجی را بچسبان:{" "}
                    <span className="mono text-neon">store.steampowered.com/api/appdetails?appids=ID</span>
                  </li>
                </ol>
              </>
            )}

            {lane === "local" && (
              <div className="flex flex-wrap gap-1.5">
                {GAME_DB.slice(0, 8).map((g) => (
                  <button key={g.t} className="chip" onClick={() => setRefInput(g.t)}>
                    {g.t}
                  </button>
                ))}
              </div>
            )}

            {lane === "steam" && (
              <details className="rounded-lg border border-white/8 bg-white/2 p-2 text-[10px] text-slate-400">
                <summary className="cursor-pointer font-bold text-slate-300">تنظیمات پیشرفتهٔ اتصال</summary>
                <p className="mt-2 leading-5">
                  استیم هدر CORS نمی‌فرستد؛ پروکسی‌های عمومی همیشه در دسترس نیستند. اگر پروکسی خودت را داری اینجا بگذار
                  (جای <span className="mono">{`{url}`}</span> با آدرس مقصد عوض می‌شود). اگر کار نکرد، مسیر «چسباندن متن» همیشه جواب می‌دهد.
                </p>
                <input className="field mono mt-2 text-[10px]" dir="ltr" value={proxy} onChange={(e) => setProxy(e.target.value)} placeholder="https://my-proxy/?url={url}" />
              </details>
            )}

            <Btn variant="primary" className="w-full" onClick={doImport} disabled={busy}>
              {busy ? "…در حال خواندن" : "⬇️ خواندن بازی مرجع"}
            </Btn>
          </div>

          {log.length > 0 && (
            <div className="mono mt-3 max-h-32 overflow-auto rounded-lg border border-white/8 bg-void/60 p-2 text-[10px] leading-5 text-slate-400 scroll-thin">
              {log.map((l, i) => (
                <div key={i} className={l.startsWith("✗") ? "text-rose-300" : l.startsWith("—") ? "text-slate-500" : "text-neon"}>
                  {l}
                </div>
              ))}
            </div>
          )}
        </Panel>

        {profile && (
          <Panel className="holo p-4">
            <div className="text-[10px] font-bold tracking-wider text-neon">مرجع واردشده</div>
            {profile.cover && <img src={profile.cover} alt="" className="mt-2 w-full rounded-lg border border-white/10" />}
            <h3 className="mt-2 text-lg font-black text-white">{profile.title}</h3>
            <p className="mt-1 text-[11px] leading-6 text-slate-400">{profile.tagline}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {faTags(profile.tags).map((t) => (
                <span key={t} className="chip">
                  {t}
                </span>
              ))}
            </div>
            {profile.reviewSummary && <p className="mono mt-2 text-[10px] text-emerald-300">✓ {profile.reviewSummary}</p>}
            {profile.reviewQuote && <p className="mt-1 text-[10px] leading-6 text-slate-500">«{profile.reviewQuote.slice(0, 160)}…»</p>}
          </Panel>
        )}

        <Panel className="p-4">
          <div className="text-[10px] font-bold tracking-wider text-neon">تنظیم ترکیب</div>
          <div className="mt-3 flex items-center justify-between text-[11px]">
            <span className="text-slate-300">اقتباس از مرجع</span>
            <span className="mono text-white">{ratio}٪</span>
          </div>
          <input type="range" min={40} max={90} step={5} value={ratio} onChange={(e) => setRatio(Number(e.target.value))} className="mt-1 w-full accent-[#7c5cff]" />
          <div className="ratio-bar mt-2">
            <span style={{ width: `${ratio}%`, background: "linear-gradient(90deg,#7c5cff,#4a2fd6)" }} />
            <span style={{ width: `${100 - ratio}%`, background: "linear-gradient(90deg,#ff4d9d,#ffc65c)" }} />
          </div>

          <div className="mt-3 space-y-2">
            <input className="field" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="نام بازی جدید (اختیاری)" />
            <div className="flex items-center gap-2">
              <span className="mono text-[10px] text-slate-500">بذر خلاقیت</span>
              <input className="field mono flex-1 text-[11px]" value={seed} onChange={(e) => setSeed(Number(e.target.value) || 0)} dir="ltr" />
              <Btn variant="ghost" onClick={() => setSeed(Math.floor(Math.random() * 99999))} title="بذر تازه">
                <span className="dice-spin">🎲</span>
              </Btn>
            </div>
          </div>

          <div className="mt-3 grid gap-2">
            <Btn variant="primary" onClick={build}>
              ⚙️ ساخت سند (موتور داخلی)
            </Btn>
            <Btn variant="neon" onClick={buildAi} disabled={aiBusy}>
              {aiBusy ? "…مدل می‌نویسد" : "🤖 ساخت با مدل زبانی"}
            </Btn>
            <div className="grid grid-cols-2 gap-2">
              <Btn variant="ghost" onClick={copyMdaPrompt} title="پرامپت آمادهٔ MDA را کپی کن و در هر مدل زبانی پیست کن">
                🧾 کپی پرامپت
              </Btn>
              <Btn variant="ghost" onClick={() => go("typography")}>
                🔤 فونت سند
              </Btn>
            </div>
          </div>
        </Panel>

        {mdaDocs.length > 0 && (
          <Panel className="p-4">
            <div className="text-[10px] font-bold tracking-wider text-neon">اسناد ذخیره‌شده ({mdaDocs.length})</div>
            <div className="mt-2 space-y-1.5">
              {mdaDocs.slice(0, 6).map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    setDoc(d);
                    setStageIdx(0);
                  }}
                  className={`w-full rounded-lg border p-2 text-right text-[11px] transition ${
                    doc?.id === d.id ? "border-arcade/60 bg-arcade/15 text-white" : "border-white/8 bg-white/2 text-slate-300 hover:border-arcade/40"
                  }`}
                >
                  <b className="block truncate">{d.newTitle}</b>
                  <span className="mono text-[9px] text-slate-500">
                    از {d.refTitle} · {d.adaptRatio}٪ · بذر {d.seed}
                  </span>
                </button>
              ))}
            </div>
          </Panel>
        )}
      </aside>

      {/* ---------------- سند ---------------- */}
      <section>
        {!doc ? (
          <Empty icon="📐" text="هنوز سندی ساخته نشده. بازی مرجع را وارد کن، ترکیب ۷۰/۳۰ را تنظیم کن و «ساخت سند» را بزن. خروجی یک داکیومنت مرتب MDA با حلقهٔ اصلی پیشنهادی است.">
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Btn
                variant="neon"
                onClick={() => {
                  const p = localProfile("Elden Ring");
                  if (!p) return toast("پایگاه داخلی در دسترس نیست", "warn");
                  setLane("local");
                  setRefInput("Elden Ring");
                  setProfile(p);
                  setLog(["نمونه از پایگاه داخلی بارگذاری شد"]);
                  const d = generateMda({ profile: p, adaptRatio: ratio, seed, project, audience });
                  setDoc(d);
                  dispatch({ t: "addMdaDoc", v: d });
                  toast("سند نمونه ساخته شد — حالا مرجع واقعی خودت را بده", "win");
                }}
              >
                ▶ یک سند نمونه بساز
              </Btn>
            </div>
          </Empty>
        ) : (
          <div className="space-y-3">
            <Panel className="no-print flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                <span className="mono text-neon">
                  {counts.adapt} اقتباس / {counts.creative} خلاقیت
                </span>
                <span className="ratio-bar w-40">
                  <span style={{ width: `${(counts.adapt / Math.max(1, counts.total)) * 100}%`, background: "#7c5cff" }} />
                  <span style={{ width: `${(counts.creative / Math.max(1, counts.total)) * 100}%`, background: "#ff4d9d" }} />
                </span>
                <span>منبع: {doc.source === "ai" ? "مدل زبانی 🤖" : "موتور داخلی ⚙️"}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Btn variant="ghost" className="text-xs" onClick={applyLoop}>
                  🔄 حلقه را در پروفایل بگذار
                </Btn>
                <Btn variant="ghost" className="text-xs" onClick={copyMd}>
                  📋 کپی Markdown
                </Btn>
                <Btn variant="ghost" className="text-xs" onClick={copyMdaPrompt}>
                  🧾 کپی پرامپت MDA
                </Btn>
                <Btn variant="ghost" className="text-xs" onClick={downloadMd}>
                  ⬇️ دانلود .md
                </Btn>
                <Btn variant="primary" className="text-xs" onClick={() => window.print()}>
                  🖨️ چاپ / ذخیره PDF
                </Btn>
              </div>
            </Panel>

            <article className={`doc-sheet ${state.fonts.paper ? "" : "!bg-transparent"}`}>
              {/* سرصفحهٔ سند */}
              <header className="mb-1 border-b-2 border-[#171c2e]/15 pb-4 ps-2">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <div className="doc-kicker">MDA DESIGN DOCUMENT · MECHANICS DYNAMICS AESTHETICS</div>
                    <h1 className="mt-1 text-[clamp(1.5rem,4vw,2.3rem)] font-black leading-tight text-[#10152a]">{doc.newTitle}</h1>
                    <p className="mt-1 text-[0.95em] text-[#4b5470]">
                      بازطراحی بر پایهٔ <b>{doc.refTitle}</b> — {doc.adaptRatio}٪ اقتباس، {100 - doc.adaptRatio}٪ خلاقیت
                    </p>
                  </div>
                  <div className="doc-meta">
                    <div>
                      <div className="doc-kicker">بذر</div>
                      <div className="latin text-[0.95em] font-bold">{doc.seed}</div>
                    </div>
                    <div>
                      <div className="doc-kicker">اقلام</div>
                      <div className="latin text-[0.95em] font-bold">
                        {doc.mechanics.length}M · {doc.dynamics.length}D · {doc.aesthetics.length}A
                      </div>
                    </div>
                    <div>
                      <div className="doc-kicker">تاریخ</div>
                      <div className="text-[0.85em] font-bold">{new Date(doc.createdAt).toLocaleDateString("fa-IR")}</div>
                    </div>
                  </div>
                </div>
              </header>

              {/* ۰ هویت */}
              <h2 className="doc-h2">
                <span className="num">00</span> هویت
              </h2>
              <div className="grid gap-2 md:grid-cols-3">
                {[
                  ["لوگ‌لاین", doc.identity.logline],
                  ["تم", doc.identity.theme],
                  ["حس و حال", doc.identity.mood],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-[#171c2e]/10 bg-white/70 p-3">
                    <div className="doc-kicker">{k}</div>
                    <p className="mt-1 text-[0.95em] leading-7 text-[#10152a]">{v}</p>
                  </div>
                ))}
              </div>

              {/* ۰۱ استتیک */}
              <h2 className="doc-h2">
                <span className="num">01</span> استتیک‌ها — تجربه‌ای که هدف است
              </h2>
              {doc.aesthetics.map((a, i) => (
                <DocItem key={i} i={i} {...a} />
              ))}

              {/* ۰۲ داینامیک */}
              <h2 className="doc-h2">
                <span className="num">02</span> داینامیک‌ها — رفتاری که در جریان بازی زنده می‌شود
              </h2>
              {doc.dynamics.map((d, i) => (
                <DocItem key={i} i={i} {...d} />
              ))}

              {/* ۰۳ مکانیک */}
              <h2 className="doc-h2">
                <span className="num">03</span> مکانیک‌ها — قوانین و سیستم‌ها
              </h2>
              {doc.mechanics.map((m, i) => (
                <DocItem key={i} i={i} {...m} />
              ))}

              {/* ۰۴ حلقهٔ اصلی */}
              <h2 className="doc-h2 print-page-break">
                <span className="num">04</span> CORE LOOP پیشنهادی
              </h2>
              <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
                <LoopDiagram doc={doc} active={stageIdx} onPick={setStageIdx} />
                <ol className="space-y-2">
                  {doc.loop.stages.map((s, i) => (
                    <li
                      key={i}
                      onMouseEnter={() => setStageIdx(i)}
                      className={`rounded-lg border p-3 transition ${
                        stageIdx === i ? "border-[#7c5cff] bg-white" : "border-[#171c2e]/10 bg-white/60"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="latin grid h-6 w-6 place-items-center rounded-md bg-[#171c2e] text-[11px] font-bold text-white">{i + 1}</span>
                        <b className="text-[1.02em] text-[#10152a]">{s.t}</b>
                        {s.ms && s.ms !== "—" && <span className="doc-chip ms-auto" style={{ background: "#e6faf6", color: "#0e7a68" }}>⏱ {s.ms}</span>}
                      </div>
                      <p className="mt-1 text-[0.92em] leading-7 text-[#3a4260]">{s.d}</p>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="mt-3 grid gap-2 md:grid-cols-3">
                {[
                  ["طول چرخه", doc.loop.cycle],
                  ["در هر چرخه رشد می‌کند", doc.loop.growth],
                  ["قلاب ادامه دادن", doc.loop.hook],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-[#171c2e]/10 bg-white/70 p-3">
                    <div className="doc-kicker">{k}</div>
                    <p className="mt-1 text-[0.92em] leading-7 text-[#10152a]">{v}</p>
                  </div>
                ))}
              </div>

              {/* ۰۵ تا ۰۸ */}
              <h2 className="doc-h2">
                <span className="num">05</span> خلأهایی که {100 - doc.adaptRatio}٪ رویشان نشسته
              </h2>
              <ul className="space-y-1">
                {doc.gaps.map((g, i) => (
                  <li key={i} className="text-[0.93em] leading-7 text-[#3a4260]">
                    <span className="doc-chip me-1" style={{ background: "#fff7e6", color: "#8a6210" }}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {g}
                  </li>
                ))}
              </ul>

              <h2 className="doc-h2">
                <span className="num">06</span> ریسک‌ها
              </h2>
              {doc.risks.map((r, i) => (
                <div key={i} className="doc-item" style={{ borderInlineStartColor: "#e0524d" }}>
                  <p className="text-[0.95em] leading-7 text-[#10152a]">{r}</p>
                </div>
              ))}

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h2 className="doc-h2">
                    <span className="num">07</span> پرسش‌های باز
                  </h2>
                  <ul className="space-y-1">
                    {doc.questions.map((q, i) => (
                      <li key={i} className="border-s-2 border-[#7c5cff]/60 ps-3 text-[0.93em] leading-7 text-[#3a4260]">
                        {q}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h2 className="doc-h2">
                    <span className="num">08</span> پروتوتایپ هفت‌روزه
                  </h2>
                  <ol className="space-y-1">
                    {doc.prototype.map((p, i) => (
                      <li key={i} className="text-[0.93em] leading-7 text-[#3a4260]">
                        <span className="latin me-1 text-[0.8em] text-[#6a7390]">{String(i + 1).padStart(2, "0")}</span>
                        {p}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#171c2e]/10 pt-3 text-[0.78em] text-[#6a7390]">
                <span>کارگاه لنزها · استودیو MDA — چارچوب MDA از Hunicke, LeBlanc &amp; Zubek</span>
                <span className="latin">seed {doc.seed} · ratio {doc.adaptRatio}/{100 - doc.adaptRatio}</span>
              </footer>
            </article>
          </div>
        )}

        {doc && active && (
          <div className="no-print mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat icon="🔁" value={doc.loop.stages.length} label="مرحلهٔ حلقه" />
            <Stat icon="📐" value={counts.adapt} label="قلم اقتباس‌شده" />
            <Stat icon="🎨" value={counts.creative} label="قلم خلاقانه" />
            <Stat icon="🧬" value={`${doc.adaptRatio}/${100 - doc.adaptRatio}`} label="ترکیب هدف" />
          </div>
        )}

        {doc && (
          <Panel className="no-print mt-4 p-4">
            <SectionTitle
              icon={<span>🔬</span>}
              title="قدم بعدی"
              subtitle="این سند را وارد چرخهٔ لنزها کن تا نقاط کورش پیدا شود."
              right={<Bar value={(counts.adapt / Math.max(1, counts.total)) * 100} className="w-32" />}
            />
            <div className="flex flex-wrap gap-2">
              <Btn variant="primary" onClick={() => go("project")}>
                🧬 به پروفایل بازی منتقلش کن
              </Btn>
              <Btn variant="neon" onClick={() => go("lenses")}>
                🃏 لنزهای ۱۵ (کارکرد)، ۲۳ (نوپدیدی)، ۳۲ (انتخاب معنادار)
              </Btn>
              <Btn variant="ghost" onClick={() => go("audience")}>
                👥 سنجش با مخاطب
              </Btn>
              <Btn variant="ghost" onClick={() => go("typography")}>
                🔤 فونت سند
              </Btn>
            </div>
          </Panel>
        )}
      </section>
    </div>
  );
}
