/**
 * انواع دادهٔ اصلی کارگاه لنزها
 * ---------------------------------------------------------------
 * هر چیزی که لازم باشد توسعه بدهید اینجا تعریف شده است.
 * ساختار داده‌ها عمداً ساده و تخت نگه داشته شده تا ذخیره/بازیابی
 * در localStorage و export/import JSON راحت باشد.
 */

export type Stage = "idea" | "prototype" | "vertical-slice" | "production" | "released";

export type PlatformId =
  | "pc"
  | "console"
  | "mobile"
  | "web"
  | "vr"
  | "boardgame"
  | "handheld";

/** پروفایل بازی — قلب ابزار */
export interface GameProject {
  id: string;
  title: string;
  logline: string; // توضیح یک‌خطی
  genre: string[];
  platforms: PlatformId[];
  coreLoop: string; // حلقهٔ اصلی گیم‌پلی
  mechanics: string; // مکانیک‌های کلیدی (متن آزاد)
  story: string;
  aesthetics: string; // حس و حال، آرت دایرکشن، صدا
  technology: string;
  usp: string; // امضای بازی / چیز خاصی که فقط این بازی دارد
  references: string[]; // بازی‌های مرجع
  stage: Stage;
  teamSize: number;
  budget: "hobby" | "indie" | "mid" | "aaa";
  scopeMonths: number;
  businessModel: string; // فری‌میم، پرمیوم، سابسکریپشن...
  targetAge: string; // مثلا ۱۳ تا ۲۵
  regions: string;
  risks: string;
  tags: string[]; // برچسب‌های آزاد برای موتور تشخیص
  updatedAt: number;
  createdAt: number;
}

/** یک لنز از کتاب ۱۰۰ لنز جسی شل */
export interface Lens {
  n: number; // شمارهٔ لنز
  en: string; // نام انگلیسی
  fa: string; // نام فارسی
  cat: LensCategoryId; // دستهٔ فصل
  desc: string; // چند بند توضیح فارسی
  q: string[]; // پرسش‌های خودِ لنز
  tags: string[]; // کلیدواژه‌ها برای موتور تحلیل
  custom?: boolean; // لنز سفارشی که خودتان اضافه کرده‌اید
}

export type LensCategoryId =
  | "experience"
  | "player"
  | "mechanics"
  | "balance"
  | "interface"
  | "world"
  | "multiplayer"
  | "production"
  | "business"
  | "values";

/** زاویهٔ نگاه مدل به ایده */
export interface Perspective {
  id: string;
  fa: string;
  emoji: string;
  color: string;
  tone: string; // توضیح لحن
  brief: string; // دستور پرامپت
  focus: string[]; // لنزها/موضوعاتی که این زاویه بیشتر به آن‌ها اهمیت می‌دهد
  bias: number; // −۱ بدبین تا +۱ خوشبین
}

/** دادهٔ مخاطب: می‌توانید قطعه‌های خودتان را اضافه کنید */
export interface AudienceSegment {
  id: string;
  name: string;
  share: number; // سهم تقریبی از مخاطب (٪)
  ageRange: string;
  platforms: PlatformId[];
  motivations: string[]; // انگیزه‌های بازی‌کردن
  skill: "casual" | "mid" | "hardcore";
  sessions: string; // طول/ریتم نشست
  spend: string;
  notes: string; // دیتای خودتان: نتایج پلی‌تست، نظرسنجی، دیسکورد...
  custom?: boolean;
  evidence?: string; // منبع داده
}

/** بازی مشابه پیشنهادی */
export interface SimilarGame {
  title: string;
  year?: number;
  platform?: string;
  genre: string[];
  why: string; // چرا مشابه است
  takeaway: string; // چه چیزی باید از آن برد کنیم
  score: number; // میزان شباهت ۰..۱۰۰
  source: "local" | "ai";
}

export type Verdict = "power" | "risk" | "watch" | "unknown";

/** نتیجهٔ تحلیل یک لنز */
export interface LensAnalysis {
  id: string;
  lensId: number;
  perspectiveId: string;
  mode: "engine" | "ai";
  verdict: Verdict;
  score: number; // ۰..۱۰۰
  createdAt: number;
  headline: string;
  findings: string[];
  actions: string[];
  questions: string[];
  raw?: string; // متن خام AI
  notes: string; // یادداشت خودتان
  favorite?: boolean;
}

/** تنظیمات اتصال مدل زبانی (کلید فقط در مرورگر شما ذخیره می‌شود) */
export interface LLMConfig {
  enabled: boolean;
  provider: "openai-compatible" | "gemini";
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  language: "fa" | "en";
}

/* ---------------- استودیوی MDA (مکانیک / داینامیک / استتیک) ---------------- */

export type MdaSource = "steam-api" | "steam-paste" | "local" | "manual" | "ai";

/** پروفایل بازی مرجع که از استیم یا ورودی دستی ساخته می‌شود */
export interface SteamProfile {
  appId?: string;
  title: string;
  tagline: string; // short_description
  genres: string[];
  tags: string[]; // برچسب‌های کاربر استیم
  categories: string[];
  reviewSummary?: string; // مثلاً ۹۱٪ از ۴۰٬۰۰۰ بررسی مثبت
  reviewQuote?: string; // خلاصهٔ متن بررسی‌ها
  cover?: string; // تصویر کپسول
  releaseYear?: number;
  price?: string;
  developers?: string[];
  source: MdaSource;
}

export type MdaOrigin = "adapt" | "creative";

/** یک بند در سند MDA؛ منشأ آن مشخص است (اقتباس یا خلاقیت) */
export interface MdaItem {
  text: string;
  origin: MdaOrigin;
  note?: string; // چرا / از کجا
  label?: string; // دستهٔ فرعی: منابع، کنش، اقتصاد، فشار، پاداش…
}

export interface MdaLoopStage {
  t: string; // نام مرحله
  d: string; // توضیح کوتاه
  ms?: string; // زمان تقریبی
}

export interface MdaDoc {
  id: string;
  createdAt: number;
  refTitle: string;
  newTitle: string;
  adaptRatio: number; // ۷۰
  seed: number;
  source: MdaSource;
  identity: { logline: string; theme: string; mood: string };
  aesthetics: MdaItem[];
  dynamics: MdaItem[];
  mechanics: MdaItem[];
  loop: {
    stages: MdaLoopStage[];
    cycle: string; // طول هر چرخه
    growth: string; // چه چیزی در هر چرخه عوض می‌شود
    hook: string; // قلاب ادامه دادن
  };
  gaps: string[]; // خلأهایی که ۳۰٪ خلاقیت روی آن‌ها نشسته است
  risks: string[];
  questions: string[];
  prototype: string[]; // پروتوتایپ هفت‌روزه
  aiRaw?: string;
}

/* ---------------- فونت‌ها ---------------- */

export interface CustomFont {
  id: string;
  family: string; // نام خانوادگی CSS
  label: string; // نمایشی
  kind: "fa" | "en";
  weight: string;
  sizeKB: number;
}

export interface FontSettings {
  body: string; // فونت متن (معمولاً فارسی)
  display: string; // فونت تیترها
  latin: string; // فونت متن لاتین/اعداد
  scale: number; // ضریب اندازهٔ متن سند
  paper: boolean; // پیش‌نمایش سند روی کاغذ
  custom: CustomFont[]; // فونت‌های آپلودی
  google: string[]; // خانواده‌های گوگل‌فونت افزوده‌شده
}

export interface AppState {
  version: number;
  project: GameProject;
  audience: AudienceSegment[];
  analyses: LensAnalysis[];
  customLenses: Lens[];
  mdaDocs: MdaDoc[];
  fonts: FontSettings;
  llm: LLMConfig;
  ui: {
    showExtras: boolean;
    activeTab: string;
    perspective: string;
    lastLens: number | null;
    mdaDocId: string | null;
  };
}

export interface ToastMsg {
  id: string;
  text: string;
  kind?: "info" | "win" | "warn";
}
