import type { AudienceSegment, GameProject, Lens } from "@/types";
import { CATEGORY_MAP } from "@/data/lensCategories";
import { PERSPECTIVE_MAP } from "@/data/perspectives";
import type { SimilarGame } from "@/types";

export type AiTask = "lens" | "similar" | "audience" | "report" | "mda";

export const AI_TASK_LABEL: Record<AiTask, string> = {
  lens: "تحلیل یک لنز",
  similar: "پیدا کردن بازی‌های مشابه",
  audience: "تحلیل مخاطب",
  report: "گزارش کلی طراحی",
  mda: "تولید سند MDA",
};

const PLATFORM_LABELS: Record<string, string> = {
  pc: "PC", console: "کنسول", mobile: "موبایل", web: "وب", vr: "VR/AR", boardgame: "رومیزی", handheld: "دست‌دستی",
};

export function projectBrief(p: GameProject): string {
  const f = (k: string, v: string | number | string[]) => {
    const val = Array.isArray(v) ? v.join("، ") : String(v ?? "").trim();
    return val ? `- **${k}:** ${val}` : `- **${k}:** (نامشخص)`;
  };
  return [
    "## پروفایل بازی",
    f("نام", p.title || "بی‌نام"),
    f("توضیح یک‌خطی", p.logline),
    f("ژانر", p.genre),
    f("پلتفرم", p.platforms.map((x) => PLATFORM_LABELS[x] ?? x)),
    f("حلقهٔ اصلی گیم‌پلی", p.coreLoop),
    f("مکانیک‌های کلیدی", p.mechanics),
    f("داستان", p.story),
    f("زیبایی‌شناسی و حس", p.aesthetics),
    f("فناوری", p.technology),
    f("امضای بازی / تمایز", p.usp),
    f("بازی‌های مرجع", p.references),
    f("مرحله", p.stage),
    f("تیم", p.teamSize ? `${p.teamSize} نفر` : ""),
    f("بودجه", p.budget),
    f("مدت ساخت", p.scopeMonths ? `${p.scopeMonths} ماه` : ""),
    f("مدل درآمدی", p.businessModel),
    f("سن مخاطب", p.targetAge),
    f("بازارها", p.regions),
    f("ریسک‌های شناخته‌شده", p.risks),
    f("برچسب‌ها", p.tags),
  ].join("\n");
}

export function audienceBrief(a: AudienceSegment[]): string {
  if (!a.length) return "## مخاطب\n(هنوز داده‌ای ثبت نشده است)";
  return [
    "## دادهٔ مخاطب (سهم تقریبی از کل مخاطب هدف)",
    ...a.map(
      (s) =>
        `- **${s.name}** — ${s.share}٪ | سن: ${s.ageRange} | پلتفرم: ${s.platforms
          .map((x) => PLATFORM_LABELS[x] ?? x)
          .join("، ")} | مهارت: ${s.skill} | انگیزه‌ها: ${s.motivations.join("، ")} | نشست: ${s.sessions} | هزینه: ${s.spend}\n  دیتا و یادداشت: ${s.notes || "—"}${
          s.evidence ? ` (منبع: ${s.evidence})` : ""
        }`,
    ),
  ].join("\n");
}

export function lensBrief(lens: Lens): string {
  const cat = CATEGORY_MAP[lens.cat];
  return [
    "## لنز موردنظر",
    `- شماره: ${lens.n}`,
    `- نام: ${lens.fa} (${lens.en})`,
    `- دسته: ${cat?.fa ?? lens.cat}`,
    `- توضیح: ${lens.desc}`,
    "- پرسش‌های خود لنز:",
    ...lens.q.map((q) => `  * ${q}`),
  ].join("\n");
}

export function similarBrief(games: SimilarGame[]): string {
  if (!games.length) return "";
  return [
    "## بازی‌های مشابه پیدا‌شده (به‌عنوان زمین مقایسه)",
    ...games.slice(0, 10).map((g) => `- ${g.title}${g.year ? ` (${g.year})` : ""} — شباهت ${g.score}٪ — ${g.why}`),
  ].join("\n");
}

const JSON_RULES = `فقط و فقط یک JSON معتبر برگردان؛ بدون متن اضافه، بدون \`\`\`json. جواب فارسی، روان، دقیق و ملموس باشد؛ کلی‌گویی ممنوع. هر ادعا باید به دادهٔ پروفایل یا مخاطب اشاره کند.`;

export function buildPrompt(opts: {
  task: AiTask;
  project: GameProject;
  audience: AudienceSegment[];
  lens?: Lens;
  perspectiveId?: string;
  similar?: SimilarGame[];
  extra?: string;
}): { system: string; user: string } {
  const { task, project, audience, lens, perspectiveId, similar, extra } = opts;
  const persp = perspectiveId ? PERSPECTIVE_MAP[perspectiveId] : undefined;

  const system = [
    "تو «مشاور طراحی بازی ارشد» هستی؛ ترکیبی از طراح بازی باتجربه، منتقد و تحلیلگر بازار.",
    "با چارچوب ۱۰۰ لنز کتاب The Art of Game Design اثر Jesse Schell کار می‌کنی و پرسش‌های هر لنز را به‌عنوان ابزار تحلیل به کار می‌بری.",
    "همیشه فارسی می‌نویسی، مشخص، عملیاتی و بدون تعارف. برای هر نکته دلیل یا نشانه‌ای از داده‌های پروژه ذکر می‌کنی.",
    persp ? `\nزاویهٔ نگاه فعلی: **${persp.fa}** ${persp.emoji}\nلحن: ${persp.tone}\n${persp.brief}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const base = [projectBrief(project), audienceBrief(audience), extra ?? ""].filter(Boolean).join("\n\n");

  if (task === "lens" && lens) {
    const user = [
      base,
      lensBrief(lens),
      similar ? similarBrief(similar) : "",
      "## وظیفه",
      `ایدهٔ این بازی را دقیقاً از دریچهٔ «${lens.fa}» تحلیل کن.`,
      "پرسش‌های خود لنز را یکی‌یکی و صادقانه دربارهٔ این بازی خاص جواب بده (نه کلی).",
      persp ? "تحلیل را کاملاً با زاویهٔ نگاه تعیین‌شده انجام بده." : "",
      "خروجی JSON با این ساختار:",
      `{
  "headline": "یک جملهٔ نتیجه‌گیری",
  "verdict": "power" | "watch" | "risk",
  "score": 0-100,
  "findings": ["۴ تا ۶ یافتهٔ مشخص با اشاره به دادهٔ پروژه/مخاطب"],
  "actions": ["۳ تا ۵ اقدام عملیاتی که همین هفته قابل انجام است"],
  "questions": ["۲ تا ۴ پرسش باز که طراح باید خودش جواب دهد"],
  "similarGames": [{"title":"نام بازی","why":"چرا مرتبط است","takeaway":"چه چیزی برد کنیم"}]
}`,
      JSON_RULES,
    ]
      .filter(Boolean)
      .join("\n\n");
    return { system, user };
  }

  if (task === "similar") {
    const user = [
      base,
      "## وظیفه",
      "۱) ده تا پانزده بازی مشابه و رقیب این ایده پیدا کن (از مشهورترین‌ها شروع کن و بازی‌های کوچک‌تر هم بیاور).",
      "۲) برای هرکدام بگو شبیه کدام وجه ایدهٔ من است و چه چیزی از آن باید یاد بگیرم یا پرهیز کنم.",
      "۳) جایگاه خالی بازار (gap) را مشخص کن و یک جملهٔ تمایز پیشنهاد بده.",
      "خروجی JSON:",
      `{
  "games": [{"title":"...","year":2010,"genre":["..."],"why":"...","takeaway":"...","score":80}],
  "gap": "جای خالی بازار",
  "differentiation": "پیشنهاد جملهٔ تمایز",
  "warnings": ["هشدارهایی دربارهٔ رقابت و شباهت زیاد"]
}`,
      JSON_RULES,
    ].join("\n\n");
    return { system, user };
  }

  if (task === "audience") {
    const user = [
      base,
      "## وظیفه",
      "دادهٔ مخاطبِ داده‌شده را تحلیل کن:",
      "۱) انگیزهٔ اصلی هر قطعه را با مکانیک‌های این بازی تطبیق بده و بگو کدام قطعه بیشترین ریسک نارضایتی را دارد.",
      "۲) سه تناقض میان خواستهٔ مخاطب و طراحی فعلی را نام ببر.",
      "۳) پنج پرسش پلی‌تست بنویس که مستقیماً از این داده‌ها بیرون می‌آیند.",
      "۴) اگر دیتای بیشتری لازم است، دقیقاً بگو چه داده‌ای و چطور جمعش کنم.",
      "خروجی JSON:",
      `{
  "summary": "خلاصهٔ فهم تو از مخاطب این بازی",
  "segments": [{"name":"نام قطعه","risk":"high|mid|low","because":"چرا","fit":"چه چیزی خوب کار می‌کند"}],
  "contradictions": ["تناقض‌ها"],
  "testQuestions": ["پرسش‌های پلی‌تست"],
  "dataGaps": ["داده‌های لازم"]
}`,
      JSON_RULES,
    ].join("\n\n");
    return { system, user };
  }

  if (task === "mda") {
    const mdaUser = [
      base,
      "## وظیفه",
      "تو متخصص چارچوب MDA (مکانیک ← داینامیک ← استتیک) از مقالهٔ Hunicke/LeBlanc/Zubek هستی و همزمان طراح ارشد بازی.",
      "قضاوت تو باید به دادهٔ پروژه و مخاطب هدف گره بخورد؛ اگر داده‌ای غایب است، در همان بند بگو.",
      "پرامپت کامل وظیفه در ادامه می‌آید؛ فقط JSON معتبر برگردان.",
    ].join("\n\n");
    return { system, user: mdaUser };
  }

  const user = [
    base,
    "## وظیفه",
    "گزارش کلی سلامت طراحی این بازی را بده: قوت‌ها، ریسک‌های بحرانی، شکاف‌های اطلاعاتی، پنج اولویت فوری و سه لنز که باید بعد از همه سراغشان بروم.",
    "خروجی JSON:",
    `{
  "summary": "سه جملهٔ صریح دربارهٔ وضعیت کلی",
  "strengths": ["..."],
  "risks": ["..."],
  "missingData": ["اطلاعات و داده‌های غایب"],
  "priorities": [{"title":"...","why":"...","how":"چطور"}],
  "lensNext": ["شمارهٔ لنز + نام + دلیل"],
  "oneLiner": "یک جملهٔ پچ پیشنهادی برای این بازی"
}`,
    JSON_RULES,
  ].join("\n\n");
  return { system, user };
}
