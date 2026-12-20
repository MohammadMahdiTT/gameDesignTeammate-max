import type { AudienceSegment, GameProject, Lens, LensAnalysis, Verdict } from "@/types";
import { CATEGORY_MAP } from "@/data/lensCategories";
import { PERSPECTIVE_MAP } from "@/data/perspectives";
import { PLATFORM_LABELS } from "@/data/audience";

const FIELD_LABELS: Record<string, string> = {
  title: "نام بازی",
  logline: "توضیح یک‌خطی",
  genre: "ژانر",
  platforms: "پلتفرم",
  coreLoop: "حلقهٔ اصلی گیم‌پلی",
  mechanics: "مکانیک‌های کلیدی",
  story: "داستان",
  aesthetics: "زیبایی‌شناسی و حس",
  technology: "فناوری",
  usp: "امضای بازی",
  references: "بازی‌های مرجع",
  stage: "مرحلهٔ پروژه",
  teamSize: "اندازهٔ تیم",
  budget: "بودجه",
  scopeMonths: "مدت ساخت",
  businessModel: "مدل درآمدی",
  targetAge: "سن مخاطب",
  regions: "بازارها",
  risks: "ریسک‌ها",
  tags: "برچسب‌ها",
};

export const fieldLabel = (k: string) => FIELD_LABELS[k] ?? k;

/** متن کامل پروفایل به‌عنوان کیسهٔ واژه */
function corpus(p: GameProject): string {
  return [
    p.title, p.logline, p.coreLoop, p.mechanics, p.story, p.aesthetics,
    p.technology, p.usp, p.risks, p.targetAge, p.regions, p.businessModel,
    p.genre.join(" "), p.tags.join(" "), p.references.join(" "),
  ].join(" \n ");
}

function seeded(n: number, salt = 0) {
  const x = Math.sin(n * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function pick<T>(arr: T[], n: number, seed: number): T[] {
  if (arr.length <= n) return arr;
  const copy = [...arr];
  const out: T[] = [];
  let s = seed;
  while (out.length < n && copy.length) {
    const i = Math.floor(seeded(s, n) * copy.length) % copy.length;
    out.push(copy.splice(i, 1)[0]);
    s += 7;
  }
  return out;
}

/** هم‌پوشانی کلیدواژه‌های لنز با پروفایل */
export function lensTagMatches(lens: Lens, p: GameProject): string[] {
  const c = corpus(p);
  return lens.tags.filter((t) => t.length > 2 && c.includes(t));
}

/** چه‌قدر پروژه برای این دستهٔ لنز آماده است */
export function categoryReadiness(catId: string, p: GameProject) {
  const cat = CATEGORY_MAP[catId];
  if (!cat) return { ratio: 0, missing: [] as string[] };
  const missing = cat.fields.filter((f) => {
    const v = (p as unknown as Record<string, unknown>)[f];
    if (Array.isArray(v)) return v.length === 0;
    if (typeof v === "number") return v <= 0;
    return !v || String(v).trim().length < 12;
  });
  const ratio = cat.fields.length ? (cat.fields.length - missing.length) / cat.fields.length : 0;
  return { ratio, missing: missing.map((m) => fieldLabel(String(m))) };
}

const MOTIVATION_LINK: Record<string, string[]> = {
  رقابت: ["رقابت", "تیم", "شوتر", "لدر", "استراتژی", "فایتینگ", "بتل", "موبا"],
  همکاری: ["کوآپ", "تیم", "همکاری", "اجتماع", "نقش", "دیوار"],
  کشف: ["اکتشاف", "کنجکاوی", "مترویدونیا", "پازل", "کاوش", "جهان"],
  "تسلط و مهارت": ["مهارت", "تکنیکال", "کنترل دقیق", "سختی", "سولزلایک", "پری"],
  "ابراز خود": ["شخصی‌سازی", "ابراز", "ساختن", "خلاقیت", "سندباکس", "آواتار"],
  "آرامش و بی‌فکری": ["کوئی", "آرام", "مچ", "اندلس", "کنترل"],
  "داستان و احساس": ["داستان", "روایی", "احساس", "شخصیت", "روایت"],
  "پیشرفت و عدد بالا": ["پیشرفت", "رشد", "جمع‌آوری", "اعداد", "اقتصاد", "پاداش"],
  "ساختن و خلاقیت": ["ساختن", "سندباکس", "مدیریت", "خلاقیت", "شخصی‌سازی"],
};

function audienceLink(lens: Lens, p: GameProject, audience: AudienceSegment[]) {
  const c = corpus(p);
  const segs = audience.length ? audience : [];
  const top = [...segs].sort((a, b) => b.share - a.share)[0];
  const links: string[] = [];
  for (const seg of segs) {
    for (const m of seg.motivations) {
      const keys = MOTIVATION_LINK[m] ?? [m];
      if (keys.some((k) => c.includes(k) || lens.tags.includes(k))) {
        links.push(`«${m}» در قطعهٔ ${seg.name} (${seg.share}٪ مخاطب)`);
        break;
      }
    }
  }
  const mismatch = top && !links.length;
  return { links: links.slice(0, 3), top, mismatch };
}

/**
 * موتور تحلیل داخلی (بدون نیاز به اینترنت و کلید API).
 * عدد و متن‌ها قطعی و قابل بازتولیدند؛ مدل زبانی در صورت اتصال روی همین ساختار حرف می‌زند.
 */
export function analyzeLens(
  lens: Lens,
  p: GameProject,
  audience: AudienceSegment[],
  perspectiveId: string,
): LensAnalysis {
  const cat = CATEGORY_MAP[lens.cat];
  const persp = PERSPECTIVE_MAP[perspectiveId] ?? PERSPECTIVE_MAP.optimist;
  const { ratio, missing } = categoryReadiness(lens.cat, p);
  const tagHits = lensTagMatches(lens, p);
  const aud = audienceLink(lens, p, audience);

  let score = 30 + ratio * 45 + Math.min(3, tagHits.length) * 6;
  // لنزهایی که با زاویهٔ فعلی مهم‌اند کمی وزن بیشتر می‌گیرند
  if (persp.focus.includes(lens.cat)) score += 6;
  // پروژهٔ سنگین = ریسک بیشتر در لنزهای تولید
  const load = (p.teamSize || 1) * (p.scopeMonths || 12);
  if ((lens.cat === "production" || lens.cat === "business") && load > 120) score -= 10;
  if (p.stage === "idea" && (lens.cat === "business" || lens.cat === "production")) score -= 4;
  score += persp.bias * 20;
  score = Math.max(6, Math.min(98, Math.round(score)));

  const verdict: Verdict =
    missing.length >= cat.fields.length || (ratio < 0.25 && tagHits.length === 0)
      ? "unknown"
      : score >= 68
        ? "power"
        : score >= 46
          ? "watch"
          : "risk";

  const findings: string[] = [];
  findings.push(
    verdict === "power"
      ? `پروفایل شما برای این لنز نسبتاً آماده است (${Math.round(ratio * 100)}٪ از داده‌های کلیدی موجود) و هم‌پوشانی واژه‌ها نشان می‌دهد این موضوع در ذهن شما زنده است.`
      : verdict === "unknown"
        ? `داده‌های لازم برای قضاوت دربارهٔ «${lens.fa}» کامل نیست: ${missing.join("، ")} خالی است. موتور داخلی نمی‌تواند بدون این‌ها نظر مطمئنی بدهد.`
        : `این لنز در وضعیت هشدار قرار گرفت؛ ${Math.round((1 - ratio) * 100)}٪ از داده‌های کلیدی این دسته کامل نیست.`,
  );

  if (tagHits.length) {
    findings.push(
      `نشانه‌های مشترک پروژه با این لنز: ${tagHits.slice(0, 6).join("، ")}. این‌ها نقطهٔ شروع خوبی برای شروع تحلیل‌اند.`,
    );
  } else {
    findings.push(
      `هیچ‌یک از کلیدواژه‌های این لنز (${lens.tags.slice(0, 4).join("، ")}) در پروفایل شما پیدا نشد — یا این موضوع در طراحی‌تان غایب است یا هنوز توصیفش نکرده‌اید.`,
    );
  }

  if (aud.links.length) {
    findings.push(
      `از نگاه مخاطب: ${aud.links.join(" و ")} با این لنز هم‌خوانی دارد؛ این خوش‌خبری است چون تقاضای واقعی پشت آن است.`,
    );
  } else if (aud.top) {
    findings.push(
      `مخاطب اصلی شما (${aud.top.name}، ${aud.top.share}٪) دنبال ${aud.top.motivations.slice(0, 3).join("، ")} است؛ این لنز باید با همان انگیزه‌ها گره بخورد وگرنه تمرین تئوری می‌ماند.`,
    );
  }

  const seed = lens.n;
  findings.push(...pick(cat.advice, 2, seed).map((a) => `توصیهٔ این فصل: ${a}`));
  findings.push(
    persp.bias > 0.3
      ? `از زاویهٔ «${persp.fa}»: ${pick(cat.risk, 1, seed + 3)[0]} — قابل حل است، اما باید صاحب مشخص داشته باشد.`
      : persp.bias < -0.3
        ? `از زاویهٔ «${persp.fa}»: ${pick(cat.risk, 1, seed + 5)[0]}`
        : `از زاویهٔ «${persp.fa}»: بین فرصت و ریسک تعادل بگیرید؛ ${pick(cat.risk, 1, seed + 2)[0]}`,
  );

  if (lens.cat === "business" || lens.cat === "production") {
    findings.push(
      `وضعیت پروژه: تیم ${p.teamSize || "؟"} نفر، ${p.scopeMonths || "؟"} ماه، مرحلهٔ ${
        { idea: "ایده", prototype: "پروتوتایپ", "vertical-slice": "اسلایس عمودی", production: "تولید", released: "منتشرشده" }[p.stage]
      } روی ${p.platforms.map((x) => PLATFORM_LABELS[x] ?? x).join("، ") || "؟"}.`,
    );
  }

  const actions: string[] = [];
  if (missing.length) actions.push(`در پروفایل بازی، این فیلدها را پر کنید: ${missing.join("، ")}.`);
  actions.push(
    `پاسخ نوشتاری این سه پرسش را در یادداشت همین لنز ثبت کنید: ${pick(lens.q, 3, seed + 11)
      .map((q) => `«${q}»`)
      .join(" ، ")}`,
  );
  actions.push(
    lens.cat === "multiplayer"
      ? "در پلی‌تست بعدی، رفتار اجتماعی دو بازیکن غریبه را دقیقاً ثبت کنید (نه نظرشان را)."
      : lens.cat === "business"
        ? "پچ ده‌ثانیه‌ای و سه بازی رقیب را در یک صفحه بنویسید و با دو نفر بیرون از تیم تستش کنید."
        : lens.cat === "interface"
          ? "یک پروتوتایپ کاغذی از رابط بسازید و بدون توضیح به یک تازه‌وارد بدهید."
          : "یک نسخهٔ کوچک و قابل‌آزمایش از همین لنز را در پروتوتایپ بعدی بگذارید.",
  );
  if (tagHits.length === 0) actions.push("یک برچسب کلیدی به بخش «برچسب‌ها» اضافه کنید تا موتور تحلیل دقیق‌تر شود.");

  const headline =
    verdict === "power"
      ? `«${lens.fa}» فعلاً یک قوت طراحی برای ${p.title || "بازی شما"} است.`
      : verdict === "risk"
        ? `«${lens.fa}» یک نقطهٔ ضعف احتمالی در ${p.title || "بازی شما"} است؛ زودتر سراغش بروید.`
        : verdict === "unknown"
          ? `برای «${lens.fa}» داده کافی نداریم — قضاوت با شماست.`
          : `«${lens.fa}» نیازمند بازبینی است: نه بحران، نه بی‌نقص.`;

  return {
    id: `${lens.n}-${perspectiveId}-${Date.now()}`,
    lensId: lens.n,
    perspectiveId,
    mode: "engine",
    verdict,
    score,
    createdAt: Date.now(),
    headline,
    findings: findings.slice(0, 7),
    actions,
    questions: pick(lens.q, 3, seed + 21),
    notes: "",
  };
}

/** نمرهٔ کلی سلامت طراحی (میانگین وزنی آخرین تحلیل هر لنز) */
export function overallHealth(analyses: LensAnalysis[]) {
  if (!analyses.length)
    return { score: 0, powers: 0, risks: 0, watches: 0, unknowns: 0, covered: 0 };
  const last = new Map<number, LensAnalysis>();
  for (const a of [...analyses].sort((a, b) => a.createdAt - b.createdAt)) last.set(a.lensId, a);
  const list = [...last.values()];
  const powers = list.filter((a) => a.verdict === "power").length;
  const risks = list.filter((a) => a.verdict === "risk").length;
  const watches = list.filter((a) => a.verdict === "watch").length;
  const unknowns = list.filter((a) => a.verdict === "unknown").length;
  const score = Math.round(list.reduce((s, a) => s + a.score, 0) / list.length);
  return { score, powers, risks, watches, unknowns, covered: list.length };
}

/** پنج لنزِ مهمِ بازبینی‌نشده — پیشنهاد هوشمند */
export function nextLenses(all: Lens[], p: GameProject, analyses: LensAnalysis[], count = 5) {
  const done = new Set(analyses.map((a) => a.lensId));
  const catCount: Record<string, number> = {};
  for (const a of analyses) {
    const lens = all.find((l) => l.n === a.lensId);
    if (lens) catCount[lens.cat] = (catCount[lens.cat] ?? 0) + 1;
  }
  return all
    .filter((l) => !done.has(l.n))
    .map((l) => {
      const { ratio, missing } = categoryReadiness(l.cat, p);
      const novelty = 1 - Math.min(1, (catCount[l.cat] ?? 0) / 12);
      const need = 1 - ratio;
      return { lens: l, weight: need * 0.55 + novelty * 0.3 + missing.length * 0.05 };
    })
    .sort((a, b) => b.weight - a.weight)
    .slice(0, count)
    .map((x) => x.lens);
}
