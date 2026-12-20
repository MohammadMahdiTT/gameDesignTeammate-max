import { useRef, useState } from "react";
import { useStore } from "@/store";
import { Btn, Field, Panel, SectionTitle } from "@/components/ui";
import { PROVIDER_PRESETS, callLLM } from "@/engine/llm";
import { LENS_CATEGORIES } from "@/data/lensCategories";
import type { Lens } from "@/types";

export default function Settings() {
  const { state, dispatch, toast, lenses } = useStore();
  const { llm, customLenses } = state;
  const [testing, setTesting] = useState(false);
  const [testOut, setTestOut] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const [draft, setDraft] = useState<Partial<Lens>>({
    n: Math.max(101, ...lenses.map((l) => l.n + 1)),
    fa: "",
    en: "",
    cat: "experience",
    desc: "",
    q: [],
    tags: [],
  });

  const setLLM = (v: Partial<typeof llm>) => dispatch({ t: "setLLM", v });

  const test = async () => {
    setTesting(true);
    setTestOut("");
    try {
      const out = await callLLM(
        { ...llm, enabled: true },
        [
          { role: "system", content: "تو دستیار طراح بازی هستی." },
          { role: "user", content: "فقط بنویس: اتصال برقرار است ✅" },
        ],
        { maxTokens: 40 },
      );
      setTestOut(out);
      toast("اتصال موفق بود", "win");
    } catch (e) {
      setTestOut(e instanceof Error ? e.message : "خطا");
      toast("اتصال ناموفق", "warn");
    } finally {
      setTesting(false);
    }
  };

  const importFile = (f: File) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(String(r.result));
        dispatch({ t: "import", v: data });
        toast("داده‌ها بازیابی شد", "win");
      } catch {
        toast("فایل JSON نامعتبر است", "warn");
      }
    };
    r.readAsText(f);
  };

  const addLens = () => {
    if (!draft.fa?.trim()) return toast("نام فارسی لنز لازم است", "warn");
    const lens: Lens = {
      n: draft.n ?? 101,
      fa: draft.fa.trim(),
      en: draft.en?.trim() || draft.fa.trim(),
      cat: (draft.cat ?? "experience") as Lens["cat"],
      desc: draft.desc?.trim() || "لنز سفارشی شما.",
      q: draft.q ?? [],
      tags: draft.tags ?? [],
      custom: true,
    };
    dispatch({ t: "addLens", v: lens });
    setDraft({ n: lens.n + 1, fa: "", en: "", cat: lens.cat, desc: "", q: [], tags: [] });
    toast(`لنز سفارشی «${lens.fa}» اضافه شد`, "win");
  };

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <SectionTitle
          icon={<span>🤖</span>}
          title="اتصال مدل زبانی (اختیاری)"
          subtitle="کلید فقط در localStorage مرورگر خودتان ذخیره می‌شود و هیچ سروری در کار نیست. بدون کلید هم موتور تحلیل داخلی کار می‌کند."
        />
        <div className="mb-4 flex flex-wrap gap-2">
          {PROVIDER_PRESETS.map((p) => (
            <button
              key={p.label}
              className={`chip ${llm.baseUrl === p.baseUrl && llm.provider === p.id ? "chip-on" : ""}`}
              onClick={() => setLLM({ provider: p.id, baseUrl: p.baseUrl, model: p.models[0] })}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="آدرس پایه (Base URL)" hint="هر سرویس سازگار با OpenAI؛ برای Ollama روی همان دستگاه localhost بگذارید.">
            <input className="field mono text-xs" value={llm.baseUrl} onChange={(e) => setLLM({ baseUrl: e.target.value })} />
          </Field>
          <Field label="نام مدل">
            <input className="field mono text-xs" value={llm.model} onChange={(e) => setLLM({ model: e.target.value })} />
          </Field>
          <Field label="کلید API" hint="پیشنهاد: OpenRouter (یک کلید، ده‌ها مدل) یا Gemini (رایگان).">
            <input
              className="field mono text-xs"
              type="password"
              value={llm.apiKey}
              onChange={(e) => setLLM({ apiKey: e.target.value })}
              placeholder="sk-..."
            />
          </Field>
          <Field label={`دمای مدل (${llm.temperature})`} hint="کمتر = قطعی‌تر، بیشتر = خلاقانه‌تر.">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={llm.temperature}
              onChange={(e) => setLLM({ temperature: Number(e.target.value) })}
              className="w-full accent-[#21e0c0]"
            />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Btn variant="primary" onClick={test} disabled={testing}>
            {testing ? "…" : "🔌 تست اتصال"}
          </Btn>
          <label className="chip">
            <input type="checkbox" checked={llm.enabled} onChange={(e) => setLLM({ enabled: e.target.checked })} />
            فعال‌سازی درخواست‌های هوشمند
          </label>
          {testOut && <span className="mono text-xs text-neon">{testOut.slice(0, 120)}</span>}
        </div>
        <p className="mt-4 rounded-xl border border-arcade/25 bg-arcade/8 p-3 text-[11px] leading-6 text-violet-100">
          💡 می‌توانید بدون کلید کار کنید: هر جا دکمهٔ «کپی پرامپت» دیدید، پرامپت آمادهٔ حرفه‌ای را کپی کنید و در
          ChatGPT/Gemini/Claude/Copilot پیست کنید؛ خروجی را دوباره در این ابزار یادداشت کنید.
        </p>
      </Panel>

      <Panel className="p-5">
        <SectionTitle icon={<span>✏️</span>} title="لنز سفارشی" subtitle="کتاب را توسعه دهید: لنزهای خودتان را اضافه کنید؛ در همهٔ بخش‌ها شبیه لنزهای اصلی رفتار می‌کنند." />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="شماره">
            <input className="field mono" type="number" value={draft.n ?? 101} onChange={(e) => setDraft({ n: Number(e.target.value) })} />
          </Field>
          <Field label="نام فارسی">
            <input className="field" value={draft.fa ?? ""} onChange={(e) => setDraft({ fa: e.target.value })} placeholder="مثلاً لنز فرهنگ ایرانی" />
          </Field>
          <Field label="نام انگلیسی">
            <input className="field mono text-xs" value={draft.en ?? ""} onChange={(e) => setDraft({ en: e.target.value })} />
          </Field>
          <Field label="دسته">
            <select className="field" value={draft.cat} onChange={(e) => setDraft({ cat: e.target.value as Lens["cat"] })}>
              {LENS_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.fa}
                </option>
              ))}
            </select>
          </Field>
          <div className="md:col-span-2">
            <Field label="توضیح">
              <textarea className="field min-h-20" value={draft.desc ?? ""} onChange={(e) => setDraft({ desc: e.target.value })} />
            </Field>
          </div>
          <Field label="پرسش‌ها (هر خط یک پرسش)">
            <textarea
              className="field min-h-20"
              value={(draft.q ?? []).join("\n")}
              onChange={(e) => setDraft({ q: e.target.value.split("\n").filter((x) => x.trim()) })}
            />
          </Field>
          <Field label="برچسب‌ها (با کاما جدا کنید)">
            <input
              className="field"
              value={(draft.tags ?? []).join("، ")}
              onChange={(e) => setDraft({ tags: e.target.value.split(/[،,]/).map((t) => t.trim()).filter(Boolean) })}
            />
          </Field>
        </div>
        <Btn variant="neon" className="mt-4" onClick={addLens}>
          + افزودن لنز
        </Btn>
        {customLenses.length > 0 && (
          <div className="mt-4 space-y-2">
            {customLenses.map((l) => (
              <div key={l.n} className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-white/2 p-3">
                <div>
                  <b className="text-xs text-white">
                    {l.n} · {l.fa}
                  </b>
                  <p className="mono text-[10px] text-slate-500">{l.en}</p>
                </div>
                <Btn variant="ghost" onClick={() => dispatch({ t: "removeLens", n: l.n })}>
                  🗑️
                </Btn>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel className="p-5">
        <SectionTitle icon={<span>💾</span>} title="داده‌های شما" subtitle="همه‌چیز فقط در همین مرورگر است؛ برای جابه‌جایی بین لپ‌تاپ و گوشی، خروجی JSON بگیرید." />
        <div className="flex flex-wrap gap-2">
          <Btn
            variant="ghost"
            onClick={() => {
              const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = "lens-workshop-backup.json";
              a.click();
              toast("نسخهٔ پشتیبان دانلود شد", "win");
            }}
          >
            ⬇️ پشتیبان‌گیری
          </Btn>
          <Btn variant="ghost" onClick={() => fileRef.current?.click()}>
            ⬆️ بازیابی از فایل
          </Btn>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])}
          />
          <Btn
            variant="ghost"
            onClick={() => {
              if (confirm("همهٔ داده‌ها (پروفایل، مخاطب‌ها، تحلیل‌ها) پاک شود؟")) {
                dispatch({ t: "reset" });
                toast("همه‌چیز به حالت اول برگشت", "warn");
              }
            }}
          >
            ♻️ بازنشانی کامل
          </Btn>
        </div>
      </Panel>

      <Panel className="p-5">
        <SectionTitle icon={<span>🚀</span>} title="اجرا در هر جا" subtitle="این ابزار کاملاً سمت مرورگر است؛ بک‌اند ندارد." />
        <ol className="space-y-2 text-xs leading-7 text-slate-300">
          <li>۱) خروجی build پوشهٔ <span className="mono text-neon">dist</span> را روی GitHub Pages / Netlify / Vercel بگذارید.</li>
          <li>۲) همین فایل HTML را می‌توانید روی گوشی یا لپ‌تاپ باز کنید؛ آفلاین هم کار می‌کند.</li>
          <li>۳) برای توسعه: ساختار فایل‌ها جدا و ماژولار است — <span className="mono text-neon">src/data/lenses</span> برای لنزها، <span className="mono text-neon">src/engine</span> برای منطق تحلیل، <span className="mono text-neon">src/views</span> برای صفحه‌ها.</li>
          <li>۴) کلید API هرگز در کد ذخیره نمی‌شود و در خروجی build وجود ندارد.</li>
        </ol>
      </Panel>
    </div>
  );
}
