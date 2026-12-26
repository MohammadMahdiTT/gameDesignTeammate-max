import type { MdaOrigin } from "@/types";

/**
 * دانش چارچوب MDA (Mechanics → Dynamics → Aesthetics)
 * Hunicke, LeBlanc & Zubek — 2004
 * -------------------------------------------------------------
 * توسعه: هر آرایهٔ زیر را که بزرگ‌تر کنید، خروجی مولید متنوع‌تر می‌شود.
 * `tags` همان برچسب‌های استیم (انگلیسی) هستند تا ورودی استیم مستقیم تطبیق بگیرد.
 */

export type AestheticId =
  | "sensation"
  | "fantasy"
  | "narrative"
  | "challenge"
  | "fellowship"
  | "discovery"
  | "expression"
  | "submission";

export interface AestheticKind {
  id: AestheticId;
  fa: string;
  en: string;
  desc: string;
  signals: string[]; // برچسب‌های استیم که این استتیک را پررنگ می‌کنند
  dyn: string[]; // داینامیک‌های نشانه‌دار آن
}

export const AESTHETICS: AestheticKind[] = [
  {
    id: "sensation",
    fa: "احساسی / حس‌آمیزی",
    en: "Sensation",
    desc: "لذت حسی خودِ بازی: صدا، تصویر، لرزش، ریتم، آبداری بازخورد.",
    signals: ["Atmospheric", "Great Soundtrack", "Violent", "Blood", "Cinematic", "VR", "Rhythm", "Beautiful", "3D"],
    dyn: ["ریتم پاداش سریع", "اوج و فرود تنش حسی"],
  },
  {
    id: "fantasy",
    fa: "فانتزی / نقش‌زیستن",
    en: "Fantasy",
    desc: "فرار به هویتی دیگر؛ جهان و نقش‌هایی که بازیکن می‌خواهد در آن‌ها باشد.",
    signals: ["RPG", "Dark Fantasy", "Fantasy", "Open World", "Character Customization", "Story Rich", "Immersive Sim", "JRPG", "Medieval", "Space", "Horror"],
    dyn: ["همذات‌پنداری با آواتار", "پایبندی به نقش"],
  },
  {
    id: "narrative",
    fa: "روایت",
    en: "Narrative",
    desc: "لذت دنبال‌کردن و ساختن داستان؛ تعلیق، شخصیت، پایان‌های متفاوت.",
    signals: ["Story Rich", "Visual Novel", "Choices Matter", "Drama", "Emotional", "Narration", "Interactive Fiction", "Mystery", "Lore", "Text-Based", "Walking Simulator"],
    dyn: ["کنجکاوی روایی", "سؤال بی‌پاسخ"],
  },
  {
    id: "challenge",
    fa: "چالش / تسلط",
    en: "Challenge",
    desc: "لذت غلبه بر دشواری و رشد مهارت؛ منحنی یادگیری و پیروزیِ به‌دست‌آمده.",
    signals: ["Difficult", "Souls-like", "Precision", "PvP", "Competitive", "Fighting", "Platformer", "Twitch Gameplay", "Dark", "Strategy", "Tactics", "Challenging"],
    dyn: ["تلاش ↔ شکست ↔ اصلاح", "جریان (Flow) پایدار"],
  },
  {
    id: "fellowship",
    fa: "هم‌پیمانی / اجتماعی",
    en: "Fellowship",
    desc: "لذت بازی با دیگران: همکاری، رقابت، تعلق، نمایش جایگاه.",
    signals: ["Co-op", "Online Co-Op", "Local Co-Op", "Multiplayer", "MMORPG", "PvP", "Team-Based", "Massively Multiplayer", "Steam Achievements", "Cross-Platform"],
    dyn: ["وابستگی متقابل", "رقابت و جایگاه"],
  },
  {
    id: "discovery",
    fa: "اکتشاف / کشف",
    en: "Discovery",
    desc: "لذت دانستنِ بیشتر: نقشه‌های باز، راز، سازوکارهای پنهان، «آن‌جا چه هست؟».",
    signals: ["Exploration", "Open World", "Metroidvania", "Procedural Generation", "Sandbox", "Puzzle", "Secrets", "Environmental Storytelling", "Science"],
    dyn: ["کاوش و بازگشت با دانش", "رمزگشایی سیستم"],
  },
  {
    id: "expression",
    fa: "ابراز / ساختن",
    en: "Expression",
    desc: "لذت نشان‌دادن خود: ساختن، شخصی‌سازی، سبک بازی، به‌جاگذاشتن اثر.",
    signals: ["Sandbox", "Building", "Base Building", "City Builder", "Crafting", "Design & Illustration", "Level Editor", "Moddable", "Life Sim", "Farming Sim", "Home Decoration"],
    dyn: ["سبک شخصی", "مالکیت و نمایش"],
  },
  {
    id: "submission",
    fa: "سرگرمی / آرامش",
    en: "Submission",
    desc: "لذت بی‌فکری و عادت: نشست‌های کوتاه، پیشرفت ملایم، ریتم مطمئن.",
    signals: ["Relaxing", "Casual", "Idol", "Incremental", "Automation", "Management", "Cozy", "Simulation", "Farming", "Deckbuilder", "Card Game", "Roguelite"],
    dyn: ["چرخهٔ کوتاه و قابل پیش‌بینی", "پیشرفت خودکار"],
  },
];

export const AESTHETIC_MAP = Object.fromEntries(AESTHETICS.map((a) => [a.id, a])) as Record<AestheticId, AestheticKind>;

/* ------------------------------------------------------------------ مکانیک‌ها */
export interface MechEntry {
  id: string;
  fa: string;
  cat: string;
  tags: string[];
  label: string;
}

export const MECHANIC_LIBRARY: MechEntry[] = [
  { id: "hp", fa: "نوار جان و مرگِ بازگشت‌پذیر با نقطهٔ بازرگانی", cat: "شرایط", tags: ["Souls-like", "Action", "RPG", "Difficult"], label: "جان و شکست" },
  { id: "stam", fa: "مدیریت استقامت: هر حمله یک تصمیم هزینه‌دار است", cat: "کنش", tags: ["Souls-like", "Fighting", "Action", "Combat"], label: "هزینهٔ کنش" },
  { id: "dodge", fa: "جاخالی/پری با پنجرهٔ دعوت‌ناپذیر کوتاه", cat: "کنش", tags: ["Action", "Souls-like", "Precise", "Platformer"], label: "حرکت" },
  { id: "parry", fa: "پس‌زدن/ضدحمله با پنجرهٔ زمانی باریک", cat: "کنش", tags: ["Souls-like", "Fighting", "Parry"], label: "زمان‌بندی" },
  { id: "build", fa: "ساختن بیلد از سه رکن (سلاح/قدرت/فرمز)", cat: "پیشرفت", tags: ["RPG", "Character Customization", "Action RPG", "Build"], label: "عمق بیلد" },
  { id: "permadeath", fa: "مرگِ بخشی: منابع این چرخه از دست می‌رود، دانش می‌ماند", cat: "شرایط", tags: ["Roguelite", "Roguelike", "Perma Death", "Difficult"], label: "ریسک" },
  { id: "boots", fa: "هر دویدن/کارت یک «تواناییِ موقت» می‌دهد که با مرگ پاک می‌شود", cat: "پیشرفت", tags: ["Roguelite", "Card Game", "Deckbuilder", "Upgrades"], label: "پیشرفت موقت" },
  { id: "meta", fa: "ارتقای دائمی بیرون از چرخه با ارزِ یادگیری", cat: "پیشرفت", tags: ["Roguelite", "Idol", "Incremental", "Meta Progression"], label: "پیشرفت دائمی" },
  { id: "map", fa: "نقشهٔ قفل‌شده که با کلیدهای مهارتی باز می‌شود (مترویدوانیا)", cat: "جهان", tags: ["Metroidvania", "Exploration", "Platformer", "Backtracking"], label: "قفل مهارتی" },
  { id: "fast", fa: "سفر سریع به نقاط کشف‌شده", cat: "جهان", tags: ["Open World", "Metroidvania", "Fast Travel"], label: "حرکت در جهان" },
  { id: "phys", fa: "فیزیک به‌عنوان زبان اصلی تعامل (پرتاب، سقوط، سیال)", cat: "کنش", tags: ["Physics", "Sandbox", "Puzzle", "Simulation"], label: "شبیه‌سازی فیزیک" },
  { id: "craft", fa: "جمع‌آوری منابع و تبدیل آن‌ها در ایستگاه ساخت", cat: "منابع", tags: ["Crafting", "Survival", "Base Building", "Building"], label: "ساخت‌وساز" },
  { id: "hunger", fa: "نیازهای زنده (گرسنگی/دما/خواب) که زمان را فشار می‌دهند", cat: "منابع", tags: ["Survival", "Simulation", "Farming", "Horror"], label: "نیاز" },
  { id: "daynight", fa: "چرخهٔ روز/شب که قواعد را عوض می‌کند", cat: "جهان", tags: ["Survival", "Farming Sim", "Open World", "Day to Day"], label: "ریتم زمان" },
  { id: "base", fa: "پایگاه/مزرعهٔ قابل توسعه که هدف حملهٔ شبانه است", cat: "منابع", tags: ["Base Building", "Survival", "Tower Defense", "Farming"], label: "پایگاه" },
  { id: "auto", fa: "خط تولید خودکار؛ بازیکن مهندس می‌شود نه کارگر", cat: "منابع", tags: ["Automation", "Factory", "Management", "City Builder", "Idol"], label: "اتوماسیون" },
  { id: "econ", fa: "ارز دوگانه: ارز نرمِ چرخه و ارز سختِ هویتی", cat: "منابع", tags: ["Economy", "Trading", "Strategy", "Management", "Incremental"], label: "اقتصاد" },
  { id: "market", fa: "بازار شناور با قیمت‌های تولیدشده توسط سیستم", cat: "منابع", tags: ["Trading", "Economy", "MMORPG", "Simulation"], label: "مبادله" },
  { id: "cards", fa: "دکِ قابل‌ویرایش: هر برد، یک کارت اضافه/حذف می‌کند", cat: "سیستم", tags: ["Deckbuilder", "Card Game", "Roguelite", "Strategy"], label: "کارت" },
  { id: "turn", fa: "نوبت‌محوری با پیش‌بینی حرکت حریف", cat: "سیستم", tags: ["Turn-Based", "Tactics", "Strategy", "4X", "Puzzle"], label: "نوبت" },
  { id: "grid", fa: "فضای گسسته/شطرنجی که تصمیم را خوانا می‌کند", cat: "سیستم", tags: ["Tactics", "Puzzle", "Strategy", "Grid"], label: "فضای گسسته" },
  { id: "vision", fa: "میدان دید و اطلاعات ناقص؛ نقشهٔ سیاه", cat: "سیستم", tags: ["Tactics", "Horror", "Stealth", "Strategy", "Fog of War"], label: "اطلاعات" },
  { id: "stealth", fa: "شنیده/دی‌د‌تکتکشن به‌جای مبارزهٔ روبه‌رو", cat: "کنش", tags: ["Stealth", "Immersive Sim", "Horror", "Assassin"], label: "پنهان‌کاری" },
  { id: "aim", fa: "هدف‌گیری و کنترل اسلحه با لگد و بازگشت", cat: "کنش", tags: ["Shooter", "FPS", "TPS", "Battle Royale", "Tactical Shooter"], label: "تیراندازی" },
  { id: "recoil", fa: "بازگشت سلاح و مدیریت فشردگی شلیک", cat: "کنش", tags: ["Shooter", "FPS", "Competitive", "Tactical"], label: "کنترل" },
  { id: "loadout", fa: "انتخاب بار پیش از نبرد با هزینهٔ حمل", cat: "منابع", tags: ["Extraction Shooter", "Shooter", "Survival", "Loot"], label: "بار و ریسک" },
  { id: "extract", fa: "باید زنده به نقطهٔ خروج برسی تا برداشتی را نگه داری", cat: "شرایط", tags: ["Extraction Shooter", "Survival", "Loot", "Risk"], label: "شرط برد" },
  { id: "ai-comp", fa: "حریف/دوست مصنوعی با رفتار قابل‌پیش‌بینی", cat: "سیستم", tags: ["Singleplayer", "AI", "Shooter", "Strategy"], label: "هوش مصنوعی" },
  { id: "pvp", fa: "رقابت انسانی با مچ‌میکینگ بر پایهٔ مهارت", cat: "اجتماعی", tags: ["PvP", "Competitive", "Multiplayer", "Fighting", "MOBA"], label: "رقابت" },
  { id: "roles", fa: "نقش‌های مکمل؛ هیچ نقش تنها نمی‌تواند ببرد", cat: "اجتماعی", tags: ["Co-op", "Team-Based", "MOBA", "Hero Shooter", "MMORPG"], label: "تقسیم نقش" },
  { id: "voice", fa: "گفت‌وگوی صوتی/پینگ به‌عنوان ابزار اصلی هماهنگی", cat: "اجتماعی", tags: ["Co-op", "Online Co-Op", "Horror", "Social Deduction"], label: "ارتباط" },
  { id: "trust", fa: "اطلاعات نامتقارن و خیانت ممکن", cat: "اجتماعی", tags: ["Social Deduction", "Multiplayer", "Deception", " betrayal"], label: "اعتماد" },
  { id: "trade-social", fa: "دست‌دادن آیتم/کمک کوتاه‌مدت به غریبه‌ها بدون گفت‌وگو", cat: "اجتماعی", tags: ["Asynchronous", "Social", "Open World"], label: "همکاری ناهم‌زمان" },
  { id: "rank", fa: "رنک و فصل؛ جایگاه اجتماعی قابل‌دیدن", cat: "اجتماعی", tags: ["Competitive", "PvP", "Ranked", "Steam Leaderboards"], label: "جایگاه" },
  { id: "story-branch", fa: "شاخه‌های روایی با پیامد طولانی‌مدت", cat: "روایت", tags: ["Choices Matter", "Story Rich", "Visual Novel", "RPG"], label: "انتخاب" },
  { id: "dialogue", fa: "گفت‌وگو با زمان‌بندی و فشار اجتماعی", cat: "روایت", tags: ["Dialogue", "Visual Novel", "RPG", "Narration"], label: "گفت‌وگو" },
  { id: "env-story", fa: "روایت محیطی: اشیاء و فضا به‌جای متن", cat: "روایت", tags: ["Environmental Storytelling", "Walking Simulator", "Atmospheric", "Mystery"], label: "روایت فضا" },
  { id: "time-loop", fa: "لوپ زمانی با دانش انباشته", cat: "روایت", tags: ["Time Loop", "Puzzle", "Roguelite", "Mystery"], label: "زمان تکراری" },
  { id: "collect", fa: "شبکهٔ جمع‌آوری و تکمیل (کدکس، کلکسیون، فتح‌شدنی‌ها)", cat: "پیشرفت", tags: ["Collectible", "Completion", "Metroidvania", "Open World", "Card Game"], label: "جمع‌آوری" },
  { id: "skilltree", fa: "درخت مهارت با مسیرهای ناسازگار", cat: "پیشرفت", tags: ["RPG", "Skill Tree", "Character Customization", "JRPG"], label: "درخت مهارت" },
  { id: "relation", fa: "سیستم رابطه/اعتبار با شخصیت‌ها و گروه‌ها", cat: "پیشرفت", tags: ["Relationships", "Dating Sim", "RPG", "Life Sim", "Farming Sim"], label: "رابطه" },
  { id: "build-eco", fa: "بهینه‌سازی زنجیره: یک خروجی، ورودی سه سیستم دیگر", cat: "منابع", tags: ["Automation", "City Builder", "Management", "Strategy", "Factory"], label: "زنجیره" },
  { id: "difficulty-aids", fa: "کمکی‌های انتخابی (دسترس‌پذیری) بدون شکستن هویت بازی", cat: "رابط", tags: ["Accessible", "Casual", "Singleplayer"], label: "دسترس‌پذیری" },
  { id: "tutorial", fa: "آموزش از طریق موقعیت، نه متن", cat: "رابط", tags: ["Puzzle", "Walking Simulator", "Casual", "Family Friendly"], label: "یادگیری" },
  { id: "hud-less", fa: "حذف رابط و انتقال اطلاعات به جهان (Diegetic)", cat: "رابط", tags: ["Atmospheric", "Immersive Sim", "Horror", "Minimalist"], label: "شفافیت رابط" },
  { id: "short-session", fa: "چرخهٔ ۵ تا ۱۰ دقیقه‌ای با نقطهٔ توقف امن", cat: "رابط", tags: ["Casual", "Idol", "Free to Play", "Mobile", "Roguelite"], label: "ریتم نشست" },
  { id: "season", fa: "فصل/رویداد بازگشت‌کننده برای نگه‌داشتن بازیکن", cat: "اجتماعی", tags: ["Free to Play", "Live", "Battle Royale", "Service"], label: "زنده ماندن بازی" },
];

/* ------------------------------------------------------------------ داینامیک‌ها */
export interface DynEntry {
  id: string;
  fa: string;
  cat: string;
  tags: string[];
  aesthetic: AestheticId;
}

export const DYNAMIC_LIBRARY: DynEntry[] = [
  { id: "risk-greed", fa: "چرخهٔ طمع: «یکی دیگر» در هر لحظهٔ برداشتن", cat: "هیجان", tags: ["Roguelite", "Loot", "Extraction Shooter", "Deckbuilder"], aesthetic: "challenge" },
  { id: "spacing", fa: "فاصله‌گذاری به‌عنوان زبان اصلی نبرد (بزن و عقب برو)", cat: "ریتم", tags: ["Souls-like", "Fighting", "Action", "Parry"], aesthetic: "challenge" },
  { id: "read", fa: "خواندن الگوی حریف و تنبیه عجله", cat: "استراتژی", tags: ["Souls-like", "Fighting", "Tactics", "Turn-Based"], aesthetic: "challenge" },
  { id: "snowball", fa: "گلولهٔ برفی: برنده قوی‌تر و بازنده ضعیف‌تر می‌شود", cat: "اقتصاد", tags: ["Strategy", "MOBA", "4X", "Roguelite"], aesthetic: "submission" },
  { id: "comeback", fa: "قابلیت بازگشت از عقب بودن (کمی شانس یا مکانیک جبران)", cat: "ریتم", tags: ["Party", "Casual", "Racing", "Fighting"], aesthetic: "fellowship" },
  { id: "explore-loop", fa: "اکتشاف → نشانه → بازگشت با ابزار تازه", cat: "رفتار", tags: ["Metroidvania", "Open World", "Exploration"], aesthetic: "discovery" },
  { id: "speedrun", fa: "یافتن مسیر کوتاه‌تر در تکرار", cat: "استراتژی", tags: ["Platformer", "Speedrun", "Precision", "Difficult"], aesthetic: "challenge" },
  { id: "theorycraft", fa: "محاسبهٔ بیلد بهینه در انجمن‌ها", cat: "استراتژی", tags: ["RPG", "Deckbuilder", "MMORPG", "Min Max"], aesthetic: "discovery" },
  { id: "meta-shift", fa: "تغییر فراستند با هر بالانس", cat: "اجتماعی", tags: ["PvP", "Competitive", "MOBA", "Ranked"], aesthetic: "fellowship" },
  { id: "role-dep", fa: "وابستگی متقابل نقش‌ها در تیم", cat: "اجتماعی", tags: ["Co-op", "Team-Based", "Hero Shooter", "MMORPG"], aesthetic: "fellowship" },
  { id: "grief", fa: "پدیدار شدن رفتار سوء وقتی ابزارش باشد", cat: "اجتماعی", tags: ["Multiplayer", "Open World", "PvP", "Sandbox"], aesthetic: "fellowship" },
  { id: "emergent", fa: "راه‌حل‌هایی که طراح ندیده است", cat: "رفتار", tags: ["Sandbox", "Physics", "Immersive Sim", "Simulation"], aesthetic: "expression" },
  { id: "ritual", fa: "عادت روزانه/نشست کوتاه", cat: "ریتم", tags: ["Farming Sim", "Idol", "Incremental", "Daily"], aesthetic: "submission" },
  { id: "optimizing", fa: "وسوسهٔ بهینه‌سازی یک واحد بیشتر", cat: "اقتصاد", tags: ["Automation", "Factory", "City Builder", "Management"], aesthetic: "discovery" },
  { id: "tension-curve", fa: "مدیریت تنش: فشار → آرامش → فشار بالاتر", cat: "ریتم", tags: ["Survival", "Horror", "Roguelite", "Stealth"], aesthetic: "sensation" },
  { id: "social-story", fa: "بازیکنان داستان‌های مشترک تعریف می‌کنند", cat: "اجتماعی", tags: ["Co-op", "Multiplayer", "Sandbox"], aesthetic: "narrative" },
  { id: "projection", fa: "بازیکن معنا را از خودش قرض می‌دهد", cat: "رفتار", tags: ["Atmospheric", "Minimalist", "Walking Simulator"], aesthetic: "fantasy" },
  { id: "mastery-display", fa: "نمایش مهارت به دیگران (کِلِپ، رنک، استایل)", cat: "اجتماعی", tags: ["Competitive", "Fighting", "Rhythm", "Precision"], aesthetic: "expression" },
  { id: "scarcity", fa: "کمبود منبع، رفتار ریسکی می‌سازد", cat: "اقتصاد", tags: ["Survival", "Horror", "Resource Management", "Roguelike"], aesthetic: "challenge" },
  { id: "information-war", fa: "جنگ اطلاعات: پنهان‌کردن و فاش‌کردن", cat: "استراتژی", tags: ["Stealth", "Social Deduction", "Tactics", "Fog of War"], aesthetic: "discovery" },
  { id: "commitment", fa: "تعهد به انتخاب: بازگشت دشوار یا پرهزینه", cat: "رفتار", tags: ["Choices Matter", "Strategy", "RPG"], aesthetic: "narrative" },
  { id: "power-fantasy", fa: "قدرت فزاینده‌ای که فضا را کوچک می‌کند", cat: "رفتار", tags: ["Action RPG", "Musou", "Idol", "Power Fantasy"], aesthetic: "sensation" },
  { id: "pacing-drop", fa: "افت عمدی ریتم برای نفس‌گیری", cat: "ریتم", tags: ["Narrative", "Horror", "Walking Simulator"], aesthetic: "narrative" },
  { id: "shared-econ", fa: "اقتصاد مشترک بازیکن‌ها که تورم می‌گیرد", cat: "اقتصاد", tags: ["MMORPG", "Trading", "Player Driven Economy"], aesthetic: "fellowship" },
  { id: "deception", fa: "فریب و آزمایش اعتماد", cat: "اجتماعی", tags: ["Social Deduction", "Betrayal", "Multiplayer"], aesthetic: "fellowship" },
  { id: "ritual-coop", fa: "هماهنگی آیینی (شعار، علامت، زمان‌بندی مشترک)", cat: "اجتماعی", tags: ["Co-op", "Online Co-Op", "Raid"], aesthetic: "fellowship" },
  { id: "collect-complete", fa: "وسوسهٔ تکمیل کلکسیون", cat: "رفتار", tags: ["Collectible", "Completion", "Card Game"], aesthetic: "discovery" },
  { id: "flow-zone", fa: "حالت جریان با چالش هم‌سطح مهارت", cat: "ریتم", tags: ["Rhythm", "Puzzle", "Casual", "Relaxing"], aesthetic: "submission" },
  { id: "identity", fa: "شکل‌گیری هویت بازیکن از انتخاب‌ها", cat: "رفتار", tags: ["Character Customization", "RPG", "Choices Matter"], aesthetic: "fantasy" },
  { id: "tribe", fa: "گروه‌سازی و تعهد به گروه", cat: "اجتماعی", tags: ["MMORPG", "Guild", "Clan", "Multiplayer"], aesthetic: "fellowship" },
];

/* ------------------------------------------------------------------ عملگرهای خلاقیت (۳۰٪) */
export interface CreativeOperator {
  id: string;
  fa: string;
  what: string;
  /** جملهٔ تبدیل‌شده؛ ref = نام بازی مرجع، mech = یک مکانیک مرجع، world = فضای بازی */
  make: (ctx: { ref: string; mech: string; world: string; gap: string }) => string;
}

export const CREATIVE_OPERATORS: CreativeOperator[] = [
  {
    id: "invert",
    fa: "معکوس‌سازی هدف",
    what: "هدف بازی را برعکس کن.",
    make: ({ ref, mech }) => `هدف برعکس ${ref}: به‌جای از بین بردن، باید با همان ${mech} شرایط را «زنده و پایدار» نگه داری؛ برد یعنی بازگرداندن تعادل، نه کشتن.`,
  },
  {
    id: "subtract",
    fa: "حذف یک اندام حیاتی",
    what: "مهم‌ترین مکانیک را حذف کن و جبران بساز.",
    make: ({ ref, mech }) => `حذف ${mech} از ساختار ${ref} و جانشینی آن با «قرض‌گرفتن زمان»: بازیکن منابع مبارزه را از آینده‌اش وام می‌گیرد و با بهره پس می‌دهد.`,
  },
  {
    id: "fuse",
    fa: "پیوند با یک ژانر بیگانه",
    what: "یک ژانر کاملاً بیگانه اضافه کن.",
    make: ({ ref, world }) => `${ref} + مدیریت: هر نبرد در ${world} یک «پروندهٔ اداری» هم باز می‌کند که در حالت مدیریت باید امضا، مذاکره یا پاک شود.`,
  },
  {
    id: "scale",
    fa: "تغییر مقیاس زمان",
    what: "سرعت را عوض کن.",
    make: ({ ref, mech }) => `${ref} در مقیاس معکوس: ${mech} در کسری از ثانیه رخ می‌دهد، اما تصمیم آن هفته‌ها بعد در جهان بازی پس زده می‌شود.`,
  },
  {
    id: "asym",
    fa: "ناهم‌تقارن کردن بازیکن‌ها",
    what: "دو نقش با قواعد متفاوت.",
    make: ({ ref }) => `در نسخهٔ چندنفرهٔ این ایده، یک بازیکن ${ref} را بازی می‌کند و بازیکن دوم فقط «قوانین آن» را از بیرون ویرایش می‌کند؛ بدون دیدن جهان.`,
  },
  {
    id: "sense",
    fa: "تعویض کانال حسی",
    what: "ورودی را از چشم به گوش ببر.",
    make: ({ ref, world }) => `در این نسخه جهان ${world} به‌جای تصویر با صدا شناخته می‌شود: بازیکن ${ref} را با اکو، لرزش و سکوت جلو می‌بَرَد؛ رابط تصویری تا دقیقهٔ دهم خاموش می‌ماند.`,
  },
  {
    id: "npc",
    fa: "انتقال اختیار به غیربازیکنی‌ها",
    what: "NPCها هم هدف دارند.",
    make: ({ ref, mech }) => `همهٔ شخصیت‌های ${ref} همان ${mech} را برای خودشان اجرا می‌کنند؛ اگر بازیکن ساکن بماند، دنیا بدون او جلو می‌رود و منابع را مصرف می‌کند.`,
  },
  {
    id: "one-resource",
    fa: "تک‌منبعی کردن اقتصاد",
    what: "همه چیز را به یک ارز در بیاور.",
    make: ({ ref }) => `در این نسخه از ${ref} تنها یک منبع هست: «اعتماد». جان، پول و نفوذ همه از همان یک منبع پرداخت می‌شوند.`,
  },
  {
    id: "co-op-1",
    fa: "همکاری یک‌نفره",
    what: "تنها بازی کن، اما با دیگران.",
    make: ({ ref, mech }) => `اثر انگشت ناهم‌زمان: هر بازیکن ${ref} یک قاعده از ${mech} را تغییر می‌دهد و نسخهٔ او برای بازیکنان بعدی به‌عنوان «سابقه» بارگذاری می‌شود.`,
  },
  {
    id: "cost",
    fa: "هزینه‌دار کردن پاداش",
    what: "پاداش، چیزی را می‌گیرد.",
    make: ({ ref, mech }) => `هر پاداش در این نسخه از ${ref} بهایی دارد که پس داده می‌شود: ${mech} بعد از ارتقا، بخشی از اطلاعات رابط را برای همیشه خاموش می‌کند.`,
  },
  {
    id: "story-mech",
    fa: "روایت‌کردن مکانیک",
    what: "قوانین، شخصیت شوند.",
    make: ({ ref, world }) => `در ${world} قوانین ${ref} را شخصیت‌های زنده می‌نویسند؛ بازیکن می‌تواند با متقاعدکردن یکی از آن‌ها، یک قانون فیزیک را حذف کند.`,
  },
  {
    id: "constraint",
    fa: "محدودیت مصنوعیِ عمیق",
    what: "یک ممنوعیت بزرگ بگذار.",
    make: ({ ref }) => `ممنوعیت اصلی این نسخه از ${ref}: بازیکن هیچ‌وقت نمی‌تواند به عقب برگردد؛ نقشه بسته می‌شود و تصمیم‌ها دائمی‌اند.`,
  },
];

/* ------------------------------------------------------------------ الگوهای حلقهٔ اصلی */
export interface LoopTemplate {
  id: string;
  tags: string[];
  stages: { t: string; d: string; ms: string }[];
  cycle: string;
  growth: string;
}

export const LOOP_TEMPLATES: LoopTemplate[] = [
  {
    id: "combat-run",
    tags: ["Souls-like", "Action", "Action RPG", "Roguelite", "Shooter"],
    stages: [
      { t: "ورود به درگیری", d: "حریف/اتاق را می‌خوانی و برنامهٔ نخست را می‌چینی", ms: "۱۰–۲۰ ثانیه" },
      { t: "آزمون و تنبیه", d: "هر اشتباه هزینه دارد؛ بازیکن الگو را یاد می‌گیرد", ms: "۴۰–۹۰ ثانیه" },
      { t: "لحظهٔ بازگشت", d: "پاداش مهارت: ضربهٔ نهایی، غنیمت، افکت حسی", ms: "۱۰ ثانیه" },
      { t: "تبدیل به دائمی", d: "غنیمت به ارتقا/بیلد تبدیل می‌شود", ms: "۲۰–۴۰ ثانیه" },
      { t: "چالش تازه", d: "سطح بعد با قاعدهٔ جدید، همان مهارت را می‌شکند", ms: "—" },
    ],
    cycle: "۲ تا ۴ دقیقه برای هر چرخهٔ کامل، ۲۰ تا ۴۰ دقیقه برای یک نشست",
    growth: "مهارت بازیکن و عمق بیلد، نه فقط اعداد",
  },
  {
    id: "explore",
    tags: ["Metroidvania", "Open World", "Exploration", "Immersive Sim"],
    stages: [
      { t: "نشانه از دور", d: "یک چیز عجیب دیده می‌شود که الان دست‌نیافتنی است", ms: "۱۵ ثانیه" },
      { t: "کاوش و مانع", d: "مسیر بسته است؛ بازیکن منبع یا مهارت کم دارد", ms: "۲–۵ دقیقه" },
      { t: "کشف و رمزگشایی", d: "قاعدهٔ تازه‌ای فهمیده می‌شود", ms: "۱–۲ دقیقه" },
      { t: "بازگشت با کلید", d: "ناحیهٔ قدیم با توانایی تازه باز می‌شود", ms: "۳–۶ دقیقه" },
      { t: "بازنقشه‌کشی ذهنی", d: "جهان معنادارتر می‌شود و سؤال تازه ساخته می‌شود", ms: "—" },
    ],
    cycle: "۸ تا ۱۵ دقیقه برای هر «گره کشف»",
    growth: "دانش بازیکن دربارهٔ جهان",
  },
  {
    id: "build-optimize",
    tags: ["Automation", "Factory", "City Builder", "Management", "Base Building", "Survival"],
    stages: [
      { t: "نیاز حس می‌شود", d: "کمبود یک منبع یا گلوگاه در زنجیره", ms: "۱۰–۳۰ ثانیه" },
      { t: "طراحی راه‌حل", d: "چیدمان/خط تولید/ساختمان تازه", ms: "۱–۳ دقیقه" },
      { t: "راه‌اندازی و شکست نرم", d: "سیستم کار می‌کند اما ناقص", ms: "۱–۲ دقیقه" },
      { t: "بهینه‌سازی", d: "حذف اتلاف، افزایش ظرفیت", ms: "۲–۵ دقیقه" },
      { t: "مقیاس بزرگ‌تر", d: "راه‌حل قبلی حالا خودش مشکل تازه می‌سازد", ms: "—" },
    ],
    cycle: "۲۰ تا ۶۰ دقیقه؛ نشست‌ها خودخواه‌اند و تمام‌شدنی نیستند",
    growth: "ظرفیت و پیچیدگی سیستم‌ها",
  },
  {
    id: "social-match",
    tags: ["PvP", "MOBA", "Competitive", "Team-Based", "Battle Royale", "Hero Shooter"],
    stages: [
      { t: "انتخاب نقش و برنامه", d: "پیش از نبرد هویت تیم ساخته می‌شود", ms: "۳۰–۹۰ ثانیه" },
      { t: "درگیری و اطلاعات", d: "هر دقیقه نقشه عوض می‌شود", ms: "۳–۵ دقیقه" },
      { t: "چرخش سرنوشت", d: "یک تصمیم تیمی نتیجه را ورق می‌زند", ms: "۳۰ ثانیه" },
      { t: "داور و بازخورد", d: "نتیجه، جایگاه و درس مشخص", ms: "۱ دقیقه" },
      { t: "دوباره، اما بهتر", d: "رنک و فراستند بازیکن را به چرخه برمی‌گرداند", ms: "—" },
    ],
    cycle: "۸ تا ۲۰ دقیقه برای هر مسابقه",
    growth: "جایگاه اجتماعی و فراستند تیم",
  },
  {
    id: "narrative",
    tags: ["Story Rich", "Visual Novel", "Choices Matter", "Walking Simulator", "Narration"],
    stages: [
      { t: "کنجکاوی", d: "یک سؤال شخصی یا محیطی مطرح می‌شود", ms: "۱–۲ دقیقه" },
      { t: "جمع‌کردن تکه", d: "گفت‌وگو، مکان، شیء", ms: "۳–۸ دقیقه" },
      { t: "تصمیم پرهزینه", d: "انتخابی که چیزی را برای همیشه می‌بندد", ms: "۱ دقیقه" },
      { t: "پیامد احساسی", d: "جهان و شخصیت‌ها واکنش نشان می‌دهند", ms: "۲–۵ دقیقه" },
      { t: "بازتعریف هدف", d: "سؤال بزرگ‌تر جای سؤال قبلی را می‌گیرد", ms: "—" },
    ],
    cycle: "۱۵ تا ۳۰ دقیقه برای هر فصل کوتاه",
    growth: "رابطهٔ عاطفی بازیکن با شخصیت‌ها",
  },
  {
    id: "cozy",
    tags: ["Farming Sim", "Relaxing", "Cozy", "Life Sim", "Home Decoration", "Idol", "Incremental"],
    stages: [
      { t: "برنامهٔ امروز", d: "سه کار کوچک انتخاب می‌شود", ms: "۳۰ ثانیه" },
      { t: "انجام لذت‌بخش", d: "کارهای تکراری با بازخورد حسی خوب", ms: "۱۰–۲۰ دقیقه" },
      { t: "رشد آرام", d: "گیاه/خانه/شهر یک قدم بزرگ‌تر می‌شود", ms: "۱ دقیقه" },
      { t: "دیدن اثر دیگران", d: "مقایسه و الهام از جامعه", ms: "۲ دقیقه" },
      { t: "تعهد فردا", d: "یک چیز نیمه‌کاره، بازیکن را فردا برمی‌گرداند", ms: "—" },
    ],
    cycle: "۱۵ تا ۳۰ دقیقه روزانه",
    growth: "فضای شخصی و حس تعلق",
  },
];

/** برچسب‌های استیم → فارسی، برای نمایش در سند */
export const TAG_FA: Record<string, string> = {
  "Souls-like": "سولزلایک",
  Roguelite: "روگ‌لایت",
  Roguelike: "روگ‌لیک",
  Metroidvania: "مترویدونیا",
  "Open World": "جهان باز",
  Exploration: "اکتشاف",
  "Co-op": "کوآپ",
  "Online Co-Op": "کوآپ آنلاین",
  "Local Co-Op": "کوآپ محلی",
  PvP: "رقابت بازیکن با بازیکن",
  Competitive: "رقابتی",
  Multiplayer: "چندنفره",
  MMORPG: "MMORPG",
  Strategy: "استراتژی",
  Tactics: "تاکتیک",
  "Turn-Based": "نوبتی",
  Shooter: "تیراندازی",
  FPS: "اول‌شخص",
  TPS: "سوم‌شخص",
  RPG: "نقش‌آفرینی",
  "Action RPG": "اکشن-نقش‌آفرینی",
  Platformer: "پلتفرمر",
  Puzzle: "پازل",
  Survival: "بقا",
  Crafting: "ساختن",
  "Base Building": "پایگاه‌سازی",
  Automation: "اتوماسیون",
  "City Builder": "شهرساز",
  Management: "مدیریت",
  Simulation: "شبیه‌سازی",
  Horror: "ترسناک",
  Atmospheric: "آتمسفریک",
  "Story Rich": "داستان‌محور",
  "Visual Novel": "رمان تصویری",
  "Choices Matter": "انتخاب مؤثر",
  Sandbox: "سندباکس",
  "Procedural Generation": "تولید رویه‌ای",
  Physics: "فیزیک",
  Deckbuilder: "دک‌بیلدر",
  "Card Game": "کارتی",
  Casual: "عمومی/سبک",
  Relaxing: "آرامش‌بخش",
  Difficult: "دشوار",
  "Great Soundtrack": "موسیقی قوی",
  Violent: "خشونت",
  Cinematic: "سینمایی",
  VR: "واقعیت مجازی",
  Rhythm: "ریتم",
  "Character Customization": "شخصی‌سازی شخصیت",
  "Environmental Storytelling": "روایت محیطی",
  "Social Deduction": "استنتاج اجتماعی",
  "Farming Sim": "شبیه‌ساز مزرعه",
  "Life Sim": "شبیه‌ساز زندگی",
  "Dark Fantasy": "فانتزی تاریک",
  Stealth: "پنهان‌کاری",
  "Battle Royale": "بتل‌رویال",
  "Extraction Shooter": "اکسترکشن شوتر",
  Pixel: "پیکسلی",
  "2D": "دوبعدی",
  "3D": "سه‌بعدی",
  Free: "رایگان",
  "Early Access": "دسترسی زودهنگام",
};

export const ORIGIN_LABEL: Record<MdaOrigin, string> = {
  adapt: "اقتباس از مرجع",
  creative: "خلاقیت ۳۰٪",
};
