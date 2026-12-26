import type { AudienceSegment, GameProject, LLMConfig, MdaDoc, MdaItem, SteamProfile } from "@/types";
import { AESTHETICS, CREATIVE_OPERATORS, DYNAMIC_LIBRARY, LOOP_TEMPLATES, MECHANIC_LIBRARY, TAG_FA } from "@/data/mda";
import { inferTagsFromText } from "./steam";
import { buildPrompt } from "./prompt";
import { callLLM, parseLooseJson } from "./llm";

/* ------------------------------------------------------------ ابزارها */
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const norm = (s: string) => (s || "").toLowerCase().replace(/[\u200c\u200f]/g, " ").replace(/[^a-z0-9\u0600-\u06ff ]/g, " ").replace(/\s+/g, " ").trim();

/** برچسب‌های مرجع + مترادف‌های فارسی + داده‌های پروفایل پروژه */
function tagBag(profile: SteamProfile, project?: GameProject): Set<string> {
  const raw = [
    ...profile.tags,
    ...profile.genres,
    ...profile.categories,
    ...inferTagsFromText([profile.tagline, profile.reviewQuote, profile.title].join(" ")),
  ];
  const bag = new Set(raw.map(norm).filter(Boolean));
  for (const t of raw) {
    if (TAG_FA[t]) bag.add(norm(TAG_FA[t]));
    bag.add(norm(t.replace(/-/g, " ")));
  }
  if (project) {
    for (const t of [...project.genre, ...project.tags]) bag.add(norm(t));
  }
  return bag;
}

function affinity(tags: string[], bag: Set<string>, rnd: () => number, projectText: string): number {
  let s = 0;
  for (const t of tags) {
    const n = norm(t);
    if (!n) continue;
    if (bag.has(n)) s += 3;
    else for (const b of bag) if (b.length > 3 && (b.includes(n) || n.includes(b))) { s += 1.6; break; }
    if (projectText && n.length > 3 && projectText.includes(t.toLowerCase())) s += 0.8;
  }
  return s + rnd() * 1.1;
}

/** تعداد کل آیتم‌های سند */
const TOTALS = { m: 12, d: 9, a: 5 };

/**
 * تخصیص «بزرگ‌ترین باقیمانده» تا نسبت واقعی خروجی به هدف نزدیک بماند.
 * مثال ۷۰٪: ۲۶ قلم ← ۸ قلم خلاقیت پخش‌شده بین M / D / A
 */
function allocate(ratio: number) {
  const total = TOTALS.m + TOTALS.d + TOTALS.a;
  let target = Math.round((total * (100 - ratio)) / 100);
  target = Math.max(1, Math.min(total - 2, target));
  const keys = ["m", "d", "a"] as const;
  const raw = keys.map((k) => ({ k, v: (target * TOTALS[k]) / total }));
  const out = Object.fromEntries(raw.map((r) => [r.k, Math.floor(r.v)])) as Record<(typeof keys)[number], number>;
  let rest = target - raw.reduce((sum, r) => sum + Math.floor(r.v), 0);
  for (const r of [...raw].sort((x, y) => (y.v % 1) - (x.v % 1))) {
    if (rest <= 0) break;
    out[r.k] += 1;
    rest -= 1;
  }
  return out;
}

const worldOf = (p: SteamProfile, bag: Set<string>): string => {
  const hints: [string, string][] = [
    ["dark fantasy", "سرزمین فروپاشیده"], [" souls", "دیار نفرین‌شده"], ["horror", "جهار تاریک"],
    ["space", "مدار بی‌کران"], ["sci-fi", "کلونی لبهٔ کهکشان"], ["survival", "منطقهٔ بی‌آباد"],
    ["farming", "دهکدهٔ فصل‌ها"], ["city", "شهرِ در حال ساخت"], ["medieval", "پادشاهی مرزی"],
    ["post-apocalyptic", "ویرانه‌ی شهر"], ["underwater", "اعماق"], ["prison", "محطة محکومان"],
  ];
  const text = norm([p.title, p.tagline, p.genres.join(" "), p.tags.join(" ")].join(" "));
  for (const [k, v] of hints) if (text.includes(k)) return v;
  const fa = [...bag].filter((b) => /[؀-ۿ]/.test(b) && b.length > 3)[0];
  return fa ? `جهانِ ${fa}` : "جهان بازی";
};

const TITLE_A = ["خاکستر", "پژواک", "مرز", "سایه", "آیین", "قرض", "چراغ", "بازگشت", "سکوت", "مهره", "دین", "آستانه"];
const TITLE_B = ["آهن", "تنها", "بی‌نام", "آخرین", "شکسته", "بیدار", "گم‌شده", "سرخ", "خاموش", "جاودان"];

/* ------------------------------------------------------- مولد اصلی ۷۰/۳۰ */
export function generateMda(o: {
  profile: SteamProfile;
  newTitle?: string;
  adaptRatio?: number;
  seed?: number;
  project?: GameProject;
  audience?: AudienceSegment[];
}): MdaDoc {
  const ratio = o.adaptRatio ?? 70;
  const seed = o.seed ?? Math.floor(Math.random() * 100000);
  const rnd = mulberry32(seed + o.profile.title.length * 7);
  const bag = tagBag(o.profile, o.project);
  const projectText = norm([o.project?.coreLoop, o.project?.mechanics, o.project?.usp, o.project?.logline].join(" "));
  const world = worldOf(o.profile, bag);
  const ref = o.profile.title;

  const alloc = allocate(ratio);

  /* --- استتیک‌ها: هدف‌ها از مرجع + خلأهایی که خلاقیت روی آن‌ها می‌نشیند */
  const scored = AESTHETICS.map((a) => ({ a, s: affinity(a.signals, bag, rnd, projectText) })).sort((x, y) => y.s - x.s);
  const targetAes = scored.slice(0, TOTALS.a - alloc.a);
  const gapAes = [...scored].reverse().slice(0, alloc.a);

  const aesthetics: MdaItem[] = [
    ...targetAes.map(({ a, s }, i): MdaItem => ({
      origin: "adapt",
      label: a.fa,
      text: `${a.fa} (اولویت ${i + 1}): ${a.desc} در این نسخه همان چیزی که بازیکن از ${ref} انتظار دارد باید ${i === 0 ? "قوی‌تر" : "حفظ"} شود، اما با ${a.dyn[0]} به‌عنوان نشانهٔ اجرایی.`,
      note: `نشانه‌ها در مرجع: ${a.signals.filter((x) => bag.has(norm(x))).slice(0, 4).join("، ") || "ژانر و توضیح"} · شدت هدف: ${Math.round(Math.min(96, 55 + s * 3))}٪`,
    })),
    ...gapAes.map((g): MdaItem => ({
      origin: "creative",
      label: g.a.fa,
      text: `${g.a.fa} (فرصتِ ${100 - ratio}٪): ${ref} این استتیک را ${g.s < 3 ? "تقریباً رها کرده" : "کم‌رنگ گذاشته"} — امتیاز نشانه ${g.s.toFixed(1)} از ۹. در بازی جدید همین خلأ به ستون دوم تجربه تبدیل می‌شود؛ ${g.a.dyn[1]} باید تا ده دقیقهٔ اول حس شود.`,
      note: "هدف خلاقیت: چیزی که رقیب نمی‌دهد، ولی مخاطبِ همان بازی آرزویش را دارد.",
    })),
  ];

  /* --- مکانیک‌ها */
  const mCounts = { adapt: TOTALS.m - alloc.m, creative: alloc.m };
  const rankedM = MECHANIC_LIBRARY.map((m) => ({ m, s: affinity(m.tags, bag, rnd, projectText) }))
    .sort((x, y) => y.s - x.s)
    .filter((x) => x.s > 0.5);
  const pickedM = rankedM.slice(0, mCounts.adapt);
  const mechanics: MdaItem[] = pickedM.map(({ m, s }, i) => ({
    origin: "adapt" as const,
    label: m.label,
    text: m.fa,
    note: `از ${ref} · پیوند برچسبی ${Math.round(Math.min(99, 40 + s * 6))}٪ · زنجیرهٔ ${i + 1}`,
  }));

  /* --- داینامیک‌ها */
  const dCounts = { adapt: TOTALS.d - alloc.d, creative: alloc.d };
  const rankedD = DYNAMIC_LIBRARY.map((d) => ({ d, s: affinity(d.tags, bag, rnd, projectText) + (targetAes.some((a) => a.a.id === d.aesthetic) ? 1.2 : 0) }))
    .sort((x, y) => y.s - x.s);
  const dynamics: MdaItem[] = rankedD.slice(0, dCounts.adapt).map(({ d }) => ({
    origin: "adapt" as const,
    label: d.cat,
    text: d.fa,
    note: `زاییدهٔ مکانیک‌های بالا · خدمت‌گذار به ${AESTHETICS.find((a) => a.id === d.aesthetic)?.fa}`,
  }));

  /* --- ۳۰٪ خلاقیت با عملگرها */
  const ops = [...CREATIVE_OPERATORS].sort(() => rnd() - 0.5);
  const ctx = {
    ref,
    world,
    gap: gapAes[0]?.a.fa ?? "اکتشاف",
    mech: pickedM[0]?.m.fa.split("：")[0].split("؛")[0].slice(0, 34) || "سیستم اصلی",
  };
  const creativeMech = ops.slice(0, mCounts.creative).map((op, i) => ({
    origin: "creative" as const,
    label: op.fa,
    text: op.make({ ...ctx, mech: pickedM[i % Math.max(1, pickedM.length)]?.m.fa.split("؛")[0].slice(0, 40) || ctx.mech }),
    note: `عملگر ${i + 1} از ${mCounts.creative} · ${op.what}`,
  }));
  const creativeDyn = ops.slice(mCounts.creative, mCounts.creative + dCounts.creative).map((op, i) => ({
    origin: "creative" as const,
    label: op.fa,
    text: op.make({ ...ctx, mech: pickedM[(i + 2) % Math.max(1, pickedM.length)]?.m.fa.split("؛")[0].slice(0, 40) || ctx.mech }),
    note: `داینامیکِ نوظهور ${i + 1} · ${op.what}`,
  }));

  const allMechanics = [...mechanics, ...creativeMech];
  const allDynamics = [...dynamics, ...creativeDyn];

  /* --- حلقهٔ اصلی */
  const loopTpl = [...LOOP_TEMPLATES]
    .map((l) => ({ l, s: affinity(l.tags, bag, rnd, projectText) }))
    .sort((a, b) => b.s - a.s)[0].l;
  const keyMech = allMechanics.slice(0, 4).map((m) => m.label).filter(Boolean);
  const loop = {
    stages: loopTpl.stages.map((st, i) => ({
      t: st.t,
      d: st.d + (keyMech[i % keyMech.length] && i < 4 ? ` (به کمک «${keyMech[i % keyMech.length]}»)` : ""),
      ms: st.ms,
    })),
    cycle: loopTpl.cycle,
    growth: loopTpl.growth,
    hook: `پاداش هر چرخه دو قسمت دارد: یک بردهٔ فوری برای ${targetAes[0]?.a.fa ?? "لذت اصلی"} و یک بدهی کوچک که چرخهٔ بعد را لازم می‌کند.`,
  };

  /* --- هویت، شکاف‌ها، ریسک‌ها، سؤالات، پروتوتایپ */
  const title = o.newTitle?.trim() || `${TITLE_A[Math.floor(rnd() * TITLE_A.length)]} ${TITLE_B[Math.floor(rnd() * TITLE_B.length)]}`;
  const op0 = ops[0];
  const op1 = ops[1] ?? ops[0];

  return {
    id: `mda-${Date.now()}`,
    createdAt: Date.now(),
    refTitle: ref,
    newTitle: title,
    adaptRatio: ratio,
    seed,
    source: o.profile.source,
    identity: {
      logline: `${ref} را با ${op0.fa.toLowerCase()} دوباره بساز: ${op0.make(ctx).slice(0, 150)}`,
      theme: `چه چیزی را نمی‌توان با ${keyMech[0] ?? "مکانیک اصلی"} خرید، اما با از دست دادنش به دست می‌آید؟`,
      mood: `${world} · ${targetAes.map((t) => t.a.fa.split(" / ")[0]).join(" + ")} · ${gapAes[0]?.a.fa ?? ""}`,
    },
    aesthetics,
    dynamics: allDynamics,
    mechanics: allMechanics,
    loop,
    gaps: [
      `${gapAes[0]?.a.fa ?? "اکتشاف"} در ${ref} ضعیف است → اولین جای خلاقیت.`,
      `${gapAes[1]?.a.fa ?? "ابراز"} هیچ داینامیک پشتیبان ندارد → دومین جای خلاقیت.`,
      `عملگرهای انتخاب‌شده با بذر ${seed}: ${op0.fa}، ${op1.fa}`,
    ],
    risks: [
      `کپی‌برداری سطحی از ${ref}: اگر همان سه مکانیک را برداری و همان تجربه را بازسازی کنی، بازی «نسخهٔ ضعیف» می‌شود. تمایز در ${op0.fa} است؛ همان را زود پروتوتایپ کن.`,
      "خلأ استتیک تصادفی: افزودن استتیکی که مخاطب مرجع تو برایش پول نمی‌دهد. قبل از ساخت، در بخش مخاطبان بسنج کدام قطعه حاضر است بابت آن وقت بگذارد.",
      "ریسک اسکوپ: لیست مکانیک‌ها همیشه بزرگ‌تر از تیم است. سه مکانیک اول حلقه را بساز، بقیه را روی کاغذ نگه دار.",
    ],
    questions: [
      `اگر «${keyMech[0] ?? "مکانیک اصلی"}» را حذف کنم، بازی می‌میرد یا متولد می‌شود؟`,
      `${op0.fa} کدام انتظار شکسته را جابه‌جا می‌کند و بازیکنِ قدیمیِ ${ref} آن را می‌خرد؟`,
      "طول هر چرخه روی گوشی و روی PC چقدر است و کدام مرحله باید کوتاه‌تر شود؟",
      "بازیکن بعد از ۲۰ ساعت چه چیزی را می‌داند که در ساعت اول نمی‌دانست؟",
    ],
    prototype: [
      "روز ۱–۲: کاغذ و تاس؛ فقط ورودی/خروجی و شرط برد چرخهٔ اول.",
      "روز ۳–۴: پروتوتایپ خاکستری سه مکانیک اول حلقه؛ بدون آرت و بدون صدا.",
      "روز ۵: افزودن «عملگر خلاقیت» به‌عنوان تنها تفاوت با مرجع.",
      "روز ۶: سه نفر تست کنند؛ فقط مشاهده و ثبت جمله‌هایشان.",
      "روز ۷: تصمیم: ادامه، حذف، یا چرخش. یک صفحه بنویس.",
    ],
  };
}

/* ------------------------------------------------------- خروجی مارک‌داون */
export function mdaToMarkdown(d: MdaDoc, project?: GameProject): string {
  const items = (list: MdaItem[]) =>
    list.map((x, i) => `${i + 1}. **${x.text}**${x.label ? `\n   - \`${x.label}\`${x.origin === "creative" ? " · 🎨 خلاقیت" : " · 📐 اقتباس"}` : ""}${x.note ? `\n   - _${x.note}_` : ""}`).join("\n");
  return [
    `# سند MDA — ${d.newTitle}`,
    "",
    `> **مرجع:** ${d.refTitle} · **ترکیب:** ${d.adaptRatio}٪ اقتباس / ${100 - d.adaptRatio}٪ خلاقیت · **بذر:** ${d.seed} · **منبع داده:** ${d.source}`,
    "",
    "## ۰. هویت",
    "",
    `**لوگ‌لاین:** ${d.identity.logline}`,
    "",
    `**تم:** ${d.identity.theme}`,
    "",
    `**حس و حال:** ${d.identity.mood}`,
    "",
    "## ۱. استتیک‌ها (Aesthetics — تجربهٔ هدف)",
    "",
    items(d.aesthetics),
    "",
    "## ۲. داینامیک‌ها (Dynamics — رفتار در جریان بازی)",
    "",
    items(d.dynamics),
    "",
    "## ۳. مکانیک‌ها (Mechanics — قوانین و سیستم‌ها)",
    "",
    items(d.mechanics),
    "",
    "## ۴. حلقهٔ اصلی پیشنهادی (CORE LOOP)",
    "",
    ...d.loop.stages.map((s, i) => `**${i + 1}) ${s.t}** — ${s.d}${s.ms && s.ms !== "—" ? ` · ⏱ ${s.ms}` : ""}`),
    "",
    `- طول چرخه: ${d.loop.cycle}`,
    `- در هر چرخه رشد می‌کند: ${d.loop.growth}`,
    `- قلاب ادامه: ${d.loop.hook}`,
    "",
    "## ۵. خلأهایی که ۳۰٪ روی آن‌ها نشسته",
    "",
    ...d.gaps.map((g) => `- ${g}`),
    "",
    "## ۶. ریسک‌ها",
    "",
    ...d.risks.map((r) => `- ${r}`),
    "",
    "## ۷. پرسش‌های باز",
    "",
    ...d.questions.map((q) => `> ${q}`),
    "",
    "## ۸. پروتوتایپ هفت‌روزه",
    "",
    ...d.prototype.map((p) => `- ${p}`),
    project ? `\n---\n\n**پیوند با پروژهٔ «${project.title || "بی‌نام"}»:** ${project.logline || "لوگ‌لاین پروژه ثبت نشده است."}` : "",
    "",
    `_ساخته‌شده در کارگاه لنزها · ${new Date(d.createdAt).toLocaleString("fa-IR")}_`,
  ].join("\n");
}

/* ------------------------------------------------------- حالت مدل زبانی */
export async function generateMdaWithAI(
  cfg: LLMConfig,
  o: { profile: SteamProfile; newTitle?: string; adaptRatio?: number; project?: GameProject; audience?: AudienceSegment[] },
): Promise<MdaDoc> {
  const fallback = generateMda({ ...o, seed: Math.floor(Math.random() * 99999) });
  const { system, user } = buildPrompt({ task: "mda", project: o.project ?? ({} as GameProject), audience: o.audience ?? [] });
  const refBlock = [
    `## بازی مرجع (استیم): ${o.profile.title}`,
    `- توضیح: ${o.profile.tagline || "—"}`,
    `- ژانرها: ${o.profile.genres.join("، ") || "—"}`,
    `- برچسب‌های کاربران: ${o.profile.tags.join("، ") || "—"}`,
    `- دسته‌ها: ${o.profile.categories.join("، ") || "—"}`,
    `- وضعیت بررسی: ${o.profile.reviewSummary || "—"}`,
    `- نمونه‌ای از حرف بازیکنان: ${o.profile.reviewQuote || "—"}`,
  ].join("\n");
  const text = await callLLM(cfg, [
    { role: "system", content: system },
    {
      role: "user",
      content: [
        user,
        refBlock,
        "## وظیفه",
        `یک بازی **جدید** طراحی کن که ${o.adaptRatio ?? 70} درصد DNAاش از «${o.profile.title}» باشد و ${100 - (o.adaptRatio ?? 70)} درصد خلاقیت محض (ترکیب، حذف، معکوس‌سازی).`,
        `نام بازی جدید: ${o.newTitle?.trim() || "خودت یک نام مناسب پیشنهاد بده"}.`,
        "خروجی JSON با همین ساختار:",
        `{
  "newTitle": "…",
  "identity": {"logline":"…","theme":"…","mood":"…"},
  "aesthetics": [{"text":"…","origin":"adapt|creative","label":"نام استتیک","note":"چرا"}],
  "dynamics": [{"text":"…","origin":"adapt|creative","label":"…","note":"…"}],
  "mechanics": [{"text":"…","origin":"adapt|creative","label":"…","note":"…"}],
  "loop": {"stages":[{"t":"…","d":"…","ms":"…"}],"cycle":"…","growth":"…","hook":"…"},
  "gaps": ["…"], "risks": ["…"], "questions": ["…"], "prototype": ["…"]
}`,
        "تعداد: ۵ استتیک، ۹ داینامیک، ۱۲ مکانیک، ۵ مرحله حلقه. فقط JSON.",
      ].join("\n\n"),
    },
  ]);
  const r = parseLooseJson<Record<string, unknown>>(text);
  if (!r) throw new Error("مدل JSON برنگرداند؛ نتیجهٔ موتور داخلی نمایش داده می‌شود.");
  const arr = (v: unknown): MdaItem[] =>
    Array.isArray(v)
      ? v.map((x) => ({
          text: String((x as MdaItem)?.text ?? x ?? ""),
          origin: (x as MdaItem)?.origin === "creative" ? ("creative" as const) : ("adapt" as const),
          label: (x as MdaItem)?.label ? String((x as MdaItem).label) : undefined,
          note: (x as MdaItem)?.note ? String((x as MdaItem).note) : undefined,
        }))
      : [];
  const loop = (r.loop ?? {}) as Record<string, unknown>;
  const stages = Array.isArray(loop.stages)
    ? (loop.stages as { t?: string; d?: string; ms?: string }[]).map((s) => ({ t: String(s.t ?? ""), d: String(s.d ?? ""), ms: s.ms ? String(s.ms) : "—" }))
    : fallback.loop.stages;

  return {
    ...fallback,
    source: "ai",
    newTitle: String(r.newTitle || fallback.newTitle),
    identity: { ...fallback.identity, ...(r.identity as Record<string, string> || {}) },
    aesthetics: arr(r.aesthetics).length ? arr(r.aesthetics) : fallback.aesthetics,
    dynamics: arr(r.dynamics).length ? arr(r.dynamics) : fallback.dynamics,
    mechanics: arr(r.mechanics).length ? arr(r.mechanics) : fallback.mechanics,
    loop: {
      stages,
      cycle: String(loop.cycle || fallback.loop.cycle),
      growth: String(loop.growth || fallback.loop.growth),
      hook: String(loop.hook || fallback.loop.hook),
    },
    gaps: Array.isArray(r.gaps) ? r.gaps.map(String) : fallback.gaps,
    risks: Array.isArray(r.risks) ? r.risks.map(String) : fallback.risks,
    questions: Array.isArray(r.questions) ? r.questions.map(String) : fallback.questions,
    prototype: Array.isArray(r.prototype) ? r.prototype.map(String) : fallback.prototype,
    aiRaw: text.slice(0, 4000),
  };
}
