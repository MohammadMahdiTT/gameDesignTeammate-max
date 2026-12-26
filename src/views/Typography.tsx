import { useRef, useState } from "react";
import { useStore } from "@/store";
import { Btn, Field, Panel, SectionTitle } from "@/components/ui";
import { GOOGLE_EN, GOOGLE_FA, applyFonts, deleteFontFile, loadGoogleFamilies, registerCustomFont, saveFontFile } from "@/engine/fonts";
import type { CustomFont, FontSettings } from "@/types";

const SAMPLE_FA = "شب‌های تلنبار و یک حلقهٔ تازه؛ ۰۱۲۳۴۵۶۷۸۹";
const SAMPLE_EN = "Mechanics · Dynamics · Aesthetics 0123456789";

function FontCard({
  family,
  label,
  note,
  isFa,
  fonts,
  onSet,
}: {
  family: string;
  label: string;
  note?: string;
  isFa: boolean;
  fonts: FontSettings;
  onSet: (role: "body" | "display" | "latin", family: string, spec?: string) => void;
}) {
  const used: string[] = [
    fonts.body === family ? "متن" : "",
    fonts.display === family ? "تیتر" : "",
    fonts.latin === family ? "لاتین" : "",
  ].filter(Boolean);
  return (
    <div className="group rounded-xl border border-white/8 bg-white/3 p-3 transition hover:border-arcade/50 hover:bg-white/6">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="latin text-[10px] text-slate-500">{family}</div>
          <div className="mt-1 truncate text-xs font-bold text-slate-200">
            {label}
            {note && <span className="mr-1 font-normal text-slate-500">· {note}</span>}
          </div>
        </div>
        {used.length > 0 && <span className="chip chip-on shrink-0 text-[9px]">{used.join(" + ")}</span>}
      </div>
      <p
        className="mt-2 overflow-hidden text-ellipsis whitespace-nowrap text-lg text-white"
        style={{ fontFamily: `"${family}", var(--font-sans)` }}
        dir={isFa ? "rtl" : "ltr"}
      >
        {isFa ? SAMPLE_FA : SAMPLE_EN}
      </p>
      <div className="no-print mt-2 flex flex-wrap gap-1.5">
        {isFa ? (
          <button className="chip" onClick={() => onSet("body", family)}>
            ↩ به‌عنوان متن
          </button>
        ) : null}
        <button className="chip" onClick={() => onSet("display", family)}>
          T به‌عنوان تیتر
        </button>
        <button className="chip" onClick={() => onSet("latin", family)}>
          01 به‌عنوان لاتین
        </button>
      </div>
    </div>
  );
}

export default function Typography() {
  const { state, dispatch, toast } = useStore();
  const fonts = state.fonts;
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ label: string; kind: "fa" | "en"; weight: string }>({ label: "", kind: "fa", weight: "400" });
  const [busy, setBusy] = useState(false);

  const set = (v: Partial<FontSettings>) => {
    const next = { ...fonts, ...v };
    dispatch({ t: "setFonts", v });
    applyFonts(next);
  };

  const assign = async (role: "body" | "display" | "latin", family: string) => {
    const opt = [...GOOGLE_FA, ...GOOGLE_EN].find((o) => o.family === family);
    const custom = fonts.custom.find((c) => c.family === family);
    if (opt) loadGoogleFamilies([...fonts.google, opt.spec]);
    if (custom) await registerCustomFont(custom);
    set({ [role]: family, google: opt ? [...new Set([...fonts.google, opt.spec])] : fonts.google } as Partial<FontSettings>);
    toast(`«${family}» روی ${role === "body" ? "متن" : role === "display" ? "تیتر" : "لاتین"} اعمال شد`, "win");
  };

  const upload = async (file: File) => {
    if (!/\.(ttf|otf|woff2?|TTF|OTF|WOFF2?)$/.test(file.name)) return toast("فقط TTF / OTF / WOFF2", "warn");
    if (file.size > 3_500_000) return toast("فایل بیش از ۳٫۵ مگابایت است", "warn");
    setBusy(true);
    const family = (pending.label || file.name.replace(/\.[^.]+$/, "")).replace(/[^A-Za-z0-9\u0600-\u06ff _-]/g, "").slice(0, 30) || `Font${Date.now()}`;
    try {
      const buf = await file.arrayBuffer();
      await saveFontFile(family, buf);
      const cf: CustomFont = {
        id: Math.random().toString(36).slice(2, 8),
        family,
        label: pending.label || file.name.replace(/\.[^.]+$/, ""),
        kind: pending.kind,
        weight: pending.weight,
        sizeKB: Math.round(file.size / 1024),
      };
      const ok = await registerCustomFont(cf);
      const next = { ...fonts, custom: [...fonts.custom.filter((c) => c.family !== family), cf] };
      dispatch({ t: "setFonts", v: { custom: next.custom } });
      toast(ok ? `«${cf.label}» نصب شد` : "فایل بارگذاری شد اما فونت معتبر نبود", ok ? "win" : "warn");
      setPending({ label: "", kind: pending.kind, weight: pending.weight });
    } catch {
      toast("خواندن فایل ناموفق بود", "warn");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (family: string) => {
    await deleteFontFile(family);
    const next = fonts.custom.filter((c) => c.family !== family);
    dispatch({ t: "setFonts", v: { custom: next } });
    if (fonts.body === family || fonts.display === family || fonts.latin === family) {
      set({ body: fonts.body === family ? "Vazirmatn" : fonts.body, display: fonts.display === family ? "Vazirmatn" : fonts.display, latin: fonts.latin === family ? "Chakra Petch" : fonts.latin, custom: next });
    }
    toast("فونت حذف شد", "info");
  };

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <SectionTitle
          icon={<span>🔤</span>}
          title="فونت‌های سایت و سند"
          subtitle="سه نقش داری: متن فارسی، تیترها و حروف لاتین/اعداد. هر خانواده‌ای که انتخاب کنی فوراً روی رابط و روی سند MDA (و چاپ/PDF) اعمال می‌شود."
        />
        <div className="grid gap-3 sm:grid-cols-3">
          {(
            [
              ["body", "متن (فارسی)", fonts.body],
              ["display", "تیترها", fonts.display],
              ["latin", "لاتین و اعداد", fonts.latin],
            ] as const
          ).map(([role, label, val]) => (
            <div key={role} className="rounded-xl border border-white/8 bg-white/2 p-4">
              <div className="text-[11px] font-bold text-slate-400">{label}</div>
              <div className="mono mt-1 text-sm text-neon">{val}</div>
              <p
                className="mt-2 text-xl text-white"
                style={{ fontFamily: role === "latin" ? `"${val}", monospace` : `"${val}", var(--font-sans)` }}
                dir={role === "latin" ? "ltr" : "rtl"}
              >
                {role === "latin" ? SAMPLE_EN : SAMPLE_FA}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label={`اندازهٔ متن سند (${fonts.scale.toFixed(2)}×)`}>
            <input type="range" min={0.85} max={1.3} step={0.05} value={fonts.scale} onChange={(e) => set({ scale: Number(e.target.value) })} className="w-full accent-[#21e0c0]" />
          </Field>
          <Field label="پیش‌نمایش سند روی کاغذ">
            <label className="chip mt-1">
              <input type="checkbox" checked={fonts.paper} onChange={(e) => set({ paper: e.target.checked })} />
              کاغذ طراحی (روشن)
            </label>
          </Field>
        </div>
      </Panel>

      <Panel className="p-5">
        <SectionTitle icon={<span>🇮🇷</span>} title="فونت‌های فارسی آماده" subtitle="از کتابخانهٔ گوگل‌فونت؛ با کلیک، همان لحظه بارگذاری و اعمال می‌شود." />
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {GOOGLE_FA.map((o) => (
            <FontCard key={o.family} family={o.family} label={o.label} note={o.note} isFa fonts={fonts} onSet={assign} />
          ))}
        </div>
      </Panel>

      <Panel className="p-5">
        <SectionTitle icon={<span>🔠</span>} title="فونت‌های لاتین و نمایشی" subtitle="برای تیترها، برچسب‌ها، اعداد و کدهای سند." />
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {GOOGLE_EN.map((o) => (
            <FontCard key={o.family} family={o.family} label={o.label} note={o.note} isFa={false} fonts={fonts} onSet={assign} />
          ))}
        </div>
      </Panel>

      <Panel className="p-5">
        <SectionTitle
          icon={<span>📦</span>}
          title="افزودن فونت خودت (TTF / OTF / WOFF2)"
          subtitle="فایل فقط در همین مرورگر (IndexedDB) ذخیره می‌شود؛ بعد از انتخاب، در پیش‌نمایش و در چاپ/PDF استفاده می‌شود."
        />
        <div className="grid gap-3 md:grid-cols-4">
          <Field label="نام فونت">
            <input className="field" value={pending.label} onChange={(e) => setPending({ ...pending, label: e.target.value })} placeholder="مثلاً ایران‌یکان" />
          </Field>
          <Field label="زبان">
            <select className="field" value={pending.kind} onChange={(e) => setPending({ ...pending, kind: e.target.value as "fa" | "en" })}>
              <option value="fa">فارسی</option>
              <option value="en">لاتین</option>
            </select>
          </Field>
          <Field label="وزن">
            <select className="field" value={pending.weight} onChange={(e) => setPending({ ...pending, weight: e.target.value })}>
              {["300", "400", "500", "600", "700", "800", "900"].map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex items-end">
            <Btn variant="neon" className="w-full" disabled={busy} onClick={() => fileRef.current?.click()}>
              {busy ? "…" : "⬆️ انتخاب فایل فونت"}
            </Btn>
          </div>
        </div>
        <input ref={fileRef} type="file" accept=".ttf,.otf,.woff,.woff2" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />

        {fonts.custom.length > 0 && (
          <div className="mt-4 space-y-2">
            {fonts.custom.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/2 p-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">{c.label}</div>
                  <div className="mono text-[10px] text-slate-500">
                    {c.family} · {c.kind === "fa" ? "فارسی" : "لاتین"} · وزن {c.weight} · {c.sizeKB}KB
                  </div>
                  <div className="mt-1 truncate text-base text-slate-200" style={{ fontFamily: `"${c.family}", var(--font-sans)` }}>
                    {c.kind === "fa" ? SAMPLE_FA : SAMPLE_EN}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Btn variant="ghost" className="text-xs" onClick={() => assign(c.kind === "fa" ? "body" : "display", c.family)}>
                    استفاده
                  </Btn>
                  <Btn variant="ghost" onClick={() => remove(c.family)}>
                    🗑️
                  </Btn>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
