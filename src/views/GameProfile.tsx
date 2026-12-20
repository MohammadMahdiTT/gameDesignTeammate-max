import { useStore } from "@/store";
import { Bar, Btn, Field, Panel, SectionTitle, TagInput } from "@/components/ui";
import { projectCompletion, levelOf } from "./Dashboard";
import { PLATFORM_LABELS } from "@/data/audience";
import type { GameProject, PlatformId, Stage } from "@/types";
import { GAME_DB } from "@/data/games";

const GENRE_SUGGESTIONS = [
  "روگ‌لایت", "مترویدونیا", "پلتفرمر", "پازل", "اکشن", "شوتر", "RPG", "استراتژی", "تاکتیک نوبتی",
  "مدیریت", "شبیه‌ساز", "بقا", "سندباکس", "کوئی", "روایی", "ترس", "کوآپ", "رقابتی",
  "دک‌بیلدر", "کارتی", "ورزشی", "مسابقه‌ای", "سوسیال دداکشن", "پارتی", "آیدل", "VR", "آموزشی",
];

const TAG_SUGGESTIONS = [
  "اکتشاف", "کنجکاوی", "تسلط", "رقابت", "همکاری", "ساختن", "شخصی‌سازی", "جمع‌آوری", "پاداش",
  "اقتصاد", "شانس", "ریسک", "داستان", "احساس", "شخصیت", "ترس", "آرامش", "اعتیاد", "اجتماع",
  "گفت‌وگو", "کنترل دقیق", "بوس‌فایت", "پروسیجرال", "نوپدیدی", "تعادل", "پادشاهِ اعداد",
];

const STAGES: { id: Stage; label: string }[] = [
  { id: "idea", label: "💭 ایده" },
  { id: "prototype", label: "🧪 پروتوتایپ" },
  { id: "vertical-slice", label: "🍰 اسلایس عمودی" },
  { id: "production", label: "🏭 تولید" },
  { id: "released", label: "🚀 منتشرشده" },
];

const BUDGETS: { id: GameProject["budget"]; label: string }[] = [
  { id: "hobby", label: "سرگرمی / بدون بودجه" },
  { id: "indie", label: "ایندی" },
  { id: "mid", label: "میان‌رده" },
  { id: "aaa", label: "AAA" },
];

const PLATFORMS: PlatformId[] = ["pc", "console", "mobile", "web", "vr", "handheld", "boardgame"];

const SAMPLE: Partial<GameProject> = {
  title: "شمشیرِ آخر",
  logline: "روگ‌لایتِ دو‌بعدیِ تاریک که در آن هر شکست، یک خاطرهٔ ماندگار در شهرِ آفتاب‌گردان می‌سازد.",
  genre: ["روگ‌لایت", "اکشن", "مترویدونیا"],
  platforms: ["pc", "console"],
  coreLoop: "ورود به سیاه‌چال ← مبارزهٔ سریع با شمشیر و پری ← جمع‌آوری خاطره ← مرگ/پیروزی ← بازگشت به شهر و بازسازی آن",
  mechanics:
    "مبارزهٔ پری-محور با ریتم؛ هر خاطره یک مودیفایر دائمی روی شهر می‌گذارد؛ ۴۰ مودیفایر ترکیب‌شدنی؛ اقتصادِ خاطره برای بازسازی مغازه‌ها؛ بدون مرگ دائمی بلکه عقبرایی.",
  story: "شهرِ آفتاب‌گردان هر بار که می‌میری یادش می‌رود؛ تو تنها کسی هستی که خاطره‌ها را نگه می‌داری.",
  aesthetics: "دوبعدی دست‌کشیده، پالت سبز-طلایی، موسیقی سازهای زهی ایرانی، صدای ضرب شمشیر با ریتم موسیقی.",
  technology: "Unity، ۲۰ ماه، دونفره، پشتیبانی از دسته و کیبورد، بدون آنلاین در نسخهٔ اول.",
  usp: "شکست در بازی، شهر را بازمی‌سازد نه فقط چالش را سخت‌تر؛ پیشرفتِ دائمی در جهان نه در آمار بازیکن.",
  references: ["Hades", "Dead Cells", "Cult of the Lamb"],
  stage: "prototype",
  teamSize: 2,
  budget: "indie",
  scopeMonths: 20,
  businessModel: "پرمیوم + یک DLC کوچک بعد از انتشار",
  targetAge: "۱۸ تا ۳۴",
  regions: "ایران، ترکیه، اروپا، آمریکای شمالی",
  risks: "محتوای ۲۰ ماهه با تیم دونفره سنگین است؛ بازار روگ‌لایت اشباع؛ عمق ترکیب مودیفایرها نیاز به تست زیاد دارد.",
  tags: ["روگ‌لایت", "اکتشاف", "تسلط", "بوس‌فایت", "داستان", "پاداش", "نوپدیدی", "اقتصاد", "ترس"],
};

export default function GameProfile({ go }: { go: (t: string) => void }) {
  const { state, dispatch, toast } = useStore();
  const p = state.project;
  const set = (v: Partial<GameProject>) => dispatch({ t: "patchProject", v });
  const pct = projectCompletion(p as unknown as Record<string, unknown>);
  const lvl = levelOf(pct);

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <SectionTitle
          icon={<span>🧬</span>}
          title="پروفایل بازی"
          subtitle="هرچه دقیق‌تر بنویسید، تحلیل لنزها و پیشنهاد بازی‌های مشابه دقیق‌تر می‌شود. همه‌چیز در مرورگر خودتان ذخیره می‌شود."
          right={
            <div className="flex gap-2">
              <Btn
                variant="ghost"
                onClick={() => {
                  set(SAMPLE);
                  toast("پروفایل نمونه بارگذاری شد — می‌توانید تغییرش بدهید", "win");
                }}
              >
                🎁 بارگذاری نمونه
              </Btn>
              <Btn variant="neon" onClick={() => go("similar")}>
                بازی‌های مشابه →
              </Btn>
            </div>
          }
        />
        <div className="mb-5 flex items-center gap-3">
          <Bar value={pct} />
          <span className="mono shrink-0 text-xs text-slate-300">
            {pct}٪ · {lvl.icon} {lvl.name}
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="نام بازی" required>
            <input className="field" value={p.title} onChange={(e) => set({ title: e.target.value })} placeholder="مثلاً شمشیرِ آخر" />
          </Field>
          <Field label="امضای بازی / تمایز" hint="آن یک چیزی که فقط بازی شما دارد." required>
            <input className="field" value={p.usp} onChange={(e) => set({ usp: e.target.value })} placeholder="مثلاً: شکست، جهان را بازمی‌سازد" />
          </Field>
          <div className="md:col-span-2">
            <Field label="توضیح یک‌خطی (لوگ‌لاین)" hint="اگر در آسانسور مجبور باشید بازی‌تان را در یک جمله توصیف کنید، چه می‌گویید؟" required>
              <textarea className="field min-h-20" value={p.logline} onChange={(e) => set({ logline: e.target.value })} />
            </Field>
          </div>
          <Field label="ژانرها">
            <TagInput value={p.genre} onChange={(genre) => set({ genre })} suggestions={GENRE_SUGGESTIONS} placeholder="ژانر را بنویسید و Enter" />
          </Field>
          <Field label="پلتفرم‌های هدف">
            <div className="flex flex-wrap gap-2 rounded-xl border border-arcade/25 bg-[#06091a]/80 p-2">
              {PLATFORMS.map((pl) => {
                const on = p.platforms.includes(pl);
                return (
                  <button
                    key={pl}
                    className={`chip ${on ? "chip-on" : ""}`}
                    onClick={() =>
                      set({ platforms: on ? p.platforms.filter((x) => x !== pl) : [...p.platforms, pl] })
                    }
                  >
                    {PLATFORM_LABELS[pl]}
                  </button>
                );
              })}
            </div>
          </Field>
          <div className="md:col-span-2">
            <Field label="حلقهٔ اصلی گیم‌پلی" hint="سه تا پنج فعلی که بازیکن مدام تکرار می‌کند." required>
              <textarea className="field min-h-24" value={p.coreLoop} onChange={(e) => set({ coreLoop: e.target.value })} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="مکانیک‌های کلیدی" hint="قوانین و سیستم‌هایی که بازی شما را می‌سازند." required>
              <textarea className="field min-h-32" value={p.mechanics} onChange={(e) => set({ mechanics: e.target.value })} />
            </Field>
          </div>
          <Field label="داستان و جهان">
            <textarea className="field min-h-24" value={p.story} onChange={(e) => set({ story: e.target.value })} />
          </Field>
          <Field label="زیبایی‌شناسی، حس و صدا">
            <textarea className="field min-h-24" value={p.aesthetics} onChange={(e) => set({ aesthetics: e.target.value })} />
          </Field>
          <Field label="فناوری و محدودیت‌ها">
            <textarea className="field min-h-20" value={p.technology} onChange={(e) => set({ technology: e.target.value })} />
          </Field>
          <Field label="ریسک‌های شناخته‌شده">
            <textarea className="field min-h-20" value={p.risks} onChange={(e) => set({ risks: e.target.value })} />
          </Field>
          <Field label="بازی‌های مرجع" hint="با عنوان دقیق انگلیسی بنویسید تا موتور تشخیص بهتر کار کند.">
            <TagInput
              value={p.references}
              onChange={(references) => set({ references })}
              suggestions={GAME_DB.slice(0, 12).map((g) => g.t)}
              placeholder="مثلاً Hades"
            />
          </Field>
          <Field label="برچسب‌های کلیدی" hint="کلیدواژه‌هایی که موتور تحلیل داخلی با آن‌ها لنزها را می‌سنجد.">
            <TagInput value={p.tags} onChange={(tags) => set({ tags })} suggestions={TAG_SUGGESTIONS} placeholder="برچسب + Enter" />
          </Field>
        </div>
      </Panel>

      <Panel className="p-5">
        <SectionTitle icon={<span>📦</span>} title="زمینهٔ تولید و بازار" subtitle="برای لنزهای فصل تولید، کسب‌وکار و ناشر لازم است." />
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="مرحلهٔ پروژه">
            <select className="field" value={p.stage} onChange={(e) => set({ stage: e.target.value as Stage })}>
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="اندازهٔ تیم (نفر)">
            <input className="field mono" type="number" min={1} max={1000} value={p.teamSize} onChange={(e) => set({ teamSize: Number(e.target.value) })} />
          </Field>
          <Field label="مدت ساخت (ماه)">
            <input className="field mono" type="number" min={1} max={120} value={p.scopeMonths} onChange={(e) => set({ scopeMonths: Number(e.target.value) })} />
          </Field>
          <Field label="سطح بودجه">
            <select className="field" value={p.budget} onChange={(e) => set({ budget: e.target.value as GameProject["budget"] })}>
              {BUDGETS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="مدل درآمدی">
            <input className="field" value={p.businessModel} onChange={(e) => set({ businessModel: e.target.value })} placeholder="پرمیوم، فری‌تو‌پلی، اشتراک..." />
          </Field>
          <Field label="سن مخاطب هدف">
            <input className="field" value={p.targetAge} onChange={(e) => set({ targetAge: e.target.value })} placeholder="۱۸ تا ۳۴" />
          </Field>
          <Field label="بازارها / زبان‌ها">
            <input className="field" value={p.regions} onChange={(e) => set({ regions: e.target.value })} placeholder="ایران، اروپا، جهانی" />
          </Field>
          <div className="flex items-end">
            <Btn variant="primary" className="w-full" onClick={() => go("lenses")}>
              ذخیره و رفتن به لنزها →
            </Btn>
          </div>
        </div>
      </Panel>
    </div>
  );
}
