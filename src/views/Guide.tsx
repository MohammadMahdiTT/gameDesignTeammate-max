import { useEffect, useState } from "react";
import { useStore } from "@/store";
import { Btn, Panel, SectionTitle } from "@/components/ui";

const STEPS: { n: string; title: string; bullets: string[]; note?: string }[] = [
{
    n: "۱",
    title: "شروع: سایت را باز کنید",
    bullets: [
      "بدون ثبت‌نام، نصب و سرور. صفحهٔ نخست، داشبورد است.",
      "ذخیره‌سازی خودکار است؛ هر چیز بنویسید در مرورگر همان دستگاه می‌ماند.",
      "برای جابه‌جایی بین گوشی و لپ‌تاپ: تنظیمات ← پشتیبان‌گیری (JSON).",
    ],
    note: "اول «پروفایل بازی» را پر کنید؛ کیفیت همهٔ بخش‌های دیگر به همین داده وابسته است.",
  },
{
    n: "۲",
    title: "تعریف بازی: پروفایل بازی",
    bullets: [
      "دکمهٔ «بارگذاری نمونه» را بزنید تا یک نمونهٔ کامل ببینید، بعد جایگزینش کنید.",
      "چهار فیلد کلیدی: توضیح یک‌خطی، حلقهٔ اصلی گیم‌پلی، مکانیک‌های کلیدی، امضای بازی.",
      "ژانر/برچسب/مرجع را با Enter جدا کنید — برچسب‌ها سوخت موتور تحلیل‌اند.",
    ],
  },
{
    n: "۳",
    title: "پیدا کردن بازی‌های مشابه",
    bullets: [
      "موتور داخلی پروفایل شما را با ۹۰+ بازی مرجع مقایسه می‌کند.",
      "جعبهٔ «تحلیل تمایز» می‌گوید چقدر شبیه رقیب اصلی‌تان هستید.",
      "«افزودن به مراجع» بازی را به پروفایل برمی‌گرداند تا تحلیل دقیق‌تر شود.",
    ],
    note: "برای تحلیل هوشمند: «پیدا کردن با هوش مصنوعی» (با کلید) یا «کپی پرامپت» و پیست در هر چت‌بات.",
  },
{
    n: "۴",
    title: "مخاطب و داده‌های خودتان",
    bullets: [
      "قطعه‌های پیش‌فرض را ویرایش کنید یا «قطعهٔ جدید» بسازید.",
      "برای هر قطعه: سهم (٪)، سن، پلتفرم، مهارت، ریتم نشست و انگیزه‌ها.",
      "مهم‌ترین کادر «دیتای خودتان» است: پلی‌تست، نظرسنجی، دیسکورد.",
    ],
  },
{
    n: "۵",
    title: "آشنایی با ۱۰۰ لنز",
    bullets: [
      "هر کارت: شماره، نام فارسی/انگلیسی، چند بند توضیح و پرسش‌های لنز.",
      "جست‌وجو با نام/شماره/موضوع و فیلتر با فصل کتاب و وضعیت.",
      "«لنز تصادفی» برای وقتی که گیر کرده‌اید.",
    ],
  },
{
    n: "۶",
    title: "تحلیل یک لنز روی ایدهٔ خودتان",
    bullets: [
      "کارت لنز بالا، انتخاب زاویهٔ نگاه، بعد دکمه‌های تحلیل.",
      "موتور داخلی: آفلاین، بدون کلید، نمرهٔ ۰ تا ۱۰۰.",
      "مدل زبانی: عمیق‌تر، نیازمند کلید (گام ۷).",
      "نتیجه را در «یادداشت شما» کامل کنید و با چند زاویه مقایسه کنید.",
    ],
  },
{
    n: "۷",
    title: "اتصال مدل زبانی (اختیاری)",
    bullets: [
      "تنظیمات ← سرویس (پیشنهاد: OpenRouter یا Gemini) ← کلید API ← تست اتصال.",
      "کلید فقط در مرورگر خودتان ذخیره می‌شود؛ نه در کد، نه در build.",
      "Ollama برای اجرای مدل روی لپ‌تاپ خودتان (بدون کلید).",
    ],
    note: "راه بدون کلید: «کپی پرامپت» را بزنید، در ChatGPT/Gemini/Claude پیست کنید و نتیجه را در یادداشت لنز ذخیره کنید.",
  },
{
    n: "۸",
    title: "گزارش و خروجی",
    bullets: [
      "نمرهٔ سلامت، لنزهای ریسکی، قوت‌ها و نقشهٔ پوشش ۱۰۰ لنز.",
      "خروجی Markdown برای مستندات تیم؛ JSON برای پشتیبان‌گیری.",
      "«گزارش هوشمند» گزارش تحلیلی کامل می‌نویسد (با کلید).",
    ],
  },
{
    n: "۹",
    title: "استودیو MDA: ساخت بازی جدید از یک بازی موجود",
    bullets: [
      "نام یا آدرس صفحهٔ استیم را بده؛ اگر بسته بود، متن صفحه را کپی کن در مسیر «چسباندن متن».",
      "نسبت را تنظیم کن: پیش‌فرض ۷۰٪ اقتباس از مرجع، ۳۰٪ خلاقیت (با عملگرهای ترکیب، حذف، معکوس).",
      "خروجی: هویت، ۵ استتیک، ۹ داینامیک، ۱۲ مکانیک، نمودار حلقهٔ اصلی، ریسک‌ها و پروتوتایپ ۷ روزه.",
      "با «حلقه را در پروفایل بگذار» به بازی خودت وصلش کن؛ خروجی Markdown یا چاپ PDF بگیر.",
    ],
  },
{
    n: "۱۰",
    title: "فونت فارسی و لاتین خودت",
    bullets: [
      "بخش «فونت‌ها»: سه نقش — متن فارسی، تیترها، لاتین/اعداد.",
      "از فهرست گوگل‌فونت انتخاب کن یا فایل TTF/OTF/WOFF2 خودت را آپلود کن (فقط در همان مرورگر ذخیره می‌شود).",
      "اندازهٔ متن سند و حالت کاغذ را تنظیم کن؛ پیش‌نمایش و چاپ/PDF همان را می‌دهند.",
    ],
  },
];

const SHORTCUTS: [string, string][] = [
  ["پر کردن اطلاعات بازی", "پروفایل بازی"],
  ["دیدن رقبا و جای خالی بازار", "بازی‌های مشابه"],
  ["افزودن دادهٔ پلی‌تست", "مخاطبان"],
  ["یادآوری هر لنز برای چیست", "۱۰۰ لنز"],
  ["تحلیل ایده از یک زاویه", "کارگاه تحلیل"],
  ["کلید API و لنز سفارشی", "تنظیمات"],
  ["نمرهٔ سلامت و خروجی نهایی", "گزارش"],
  ["ساخت سند MDA از یک بازی استیم", "استودیو MDA"],
  ["تغییر فونت سایت و سند", "فونت‌ها"],
];

export default function Guide() {
  const { toast } = useStore();
  const [hasPdf, setHasPdf] = useState(true);

  // اگر هاست فقط index.html را می‌دهد (نه فایل‌های عمومی)، دکمهٔ دانلود پنهان می‌شود
  // و همیشه راه چاپ مرورگر در دسترس است.
  useEffect(() => {
    if (typeof fetch !== "function") {
      setHasPdf(false);
      return;
    }
    fetch("guide-fa.pdf", { method: "HEAD" })
      .then((r) => setHasPdf(r.ok))
      .catch(() => setHasPdf(false));
  }, []);

  const print = () => {
    window.print();
    toast("در پنجرهٔ چاپ، «Save as PDF» را انتخاب کنید", "info");
  };

  return (
    <div className="guide-print space-y-5">
      <Panel className="holo p-5">
        <SectionTitle
          icon={<span>📘</span>}
          title="راهنمای استفاده"
          subtitle="همین مسیر در قالب یک فایل PDF مرتب هم آماده شده — ۸ صفحه، گام‌به‌گام، فارسی."
          right={
            <div className="no-print flex flex-wrap gap-2">
              <Btn variant="primary" onClick={print}>
                🖨️ چاپ / ذخیره به PDF
              </Btn>
              {hasPdf && (
                <a className="btn btn-neon" href="guide-fa.pdf" target="_blank" rel="noreferrer">
                  ⬇️ دانلود PDF راهنما
                </a>
              )}
            </div>
          }
        />
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["۱۰", "گام ساده از ایده تا خروجی"],
            ["۱۰۰", "لنز کتاب شل، با توضیح فارسی"],
            ["۷۰/۳۰", "سند MDA با استودیوی بازطراحی"],
          ].map(([v, l]) => (
            <div key={l} className="rounded-xl border border-white/8 bg-white/2 p-3 text-center">
              <div className="mono text-2xl font-black text-neon">{v}</div>
              <div className="text-[11px] text-slate-400">{l}</div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel className="p-5">
        <SectionTitle icon={<span>🪜</span>} title="هشت گام" />
        <div className="grid gap-3 md:grid-cols-2">
          {STEPS.map((s) => (
            <div key={s.n} className="rounded-xl border border-white/8 bg-white/2 p-4">
              <div className="flex items-center gap-2">
                <span className="mono grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-arcade to-plasma text-xs font-bold text-white">
                  {s.n}
                </span>
                <h3 className="text-sm font-bold text-white">{s.title}</h3>
              </div>
              <ul className="mt-2 space-y-1.5">
                {s.bullets.map((b, i) => (
                  <li key={i} className="flex gap-2 text-[11px] leading-6 text-slate-300">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-neon" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              {s.note && (
                <p className="mt-3 rounded-lg border border-arcade/25 bg-arcade/10 p-2 text-[11px] leading-6 text-violet-100">
                  💡 {s.note}
                </p>
              )}
            </div>
          ))}
        </div>
      </Panel>

      <Panel className="p-5">
        <SectionTitle icon={<span>🗺️</span>} title="میان‌برها" subtitle="برای هر کار، کدام بخش را باز کنید." />
        <div className="grid gap-2 sm:grid-cols-2">
          {SHORTCUTS.map(([want, where]) => (
            <div
              key={want}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-white/2 p-3 text-xs"
            >
              <span className="text-slate-300">{want}</span>
              <span className="chip chip-on shrink-0">{where}</span>
            </div>
          ))}
        </div>
      </Panel>

      <Panel className="p-5">
        <SectionTitle icon={<span>❓</span>} title="پرسش‌های پرتکرار" />
        <div className="space-y-2">
          {[
            ["داده‌های من کجا ذخیره می‌شود؟", "در حافظهٔ مرورگر همان دستگاه (localStorage). هیچ سروری در کار نیست."],
            ["بدون اینترنت کار می‌کند؟", "بله؛ فقط درخواست به مدل زبانی اینترنت می‌خواهد."],
            ["کلید API من لو می‌رود؟", "کلید در کد و خروجی build وجود ندارد و فقط در مرورگر شماست."],
            ["می‌توانم لنز خودم را اضافه کنم؟", "بله؛ تنظیمات ← لنز سفارشی. در همهٔ بخش‌ها مثل لنزهای کتاب رفتار می‌کند."],
          ].map(([q, a]) => (
            <div key={q} className="rounded-xl border border-white/8 bg-white/2 p-3">
              <b className="text-xs text-white">{q}</b>
              <p className="mt-1 text-[11px] leading-6 text-slate-400">{a}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
