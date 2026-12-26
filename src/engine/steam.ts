import type { MdaSource, SteamProfile } from "@/types";
import { GAME_DB } from "@/data/games";
import { TAG_FA } from "@/data/mda";

/**
 * واردکنندهٔ دادهٔ بازی استیم — بدون هیچ بک‌اندی.
 * ---------------------------------------------------------------
 * استیم هدر CORS نمی‌فرستد، پس درخواست مستقیم از مرورگر بسته می‌شود.
 * چهار مسیر داریم (به همان ترتیب امتحان می‌شوند):
 *   ۱) پروکسی که خود کاربر وارد می‌کند (مطمئن‌ترین)
 *   ۲) زنجیرهٔ پروکسی‌های عمومی
 *   ۳) چسباندن متن صفحهٔ استیم یا JSON (همیشه کار می‌کند)
 *   ۴) پایگاه دانش داخلی
 */

export interface ImportStep {
  lane: string;
  ok: boolean;
  detail?: string;
}

const PROXIES: { name: string; build: (u: string) => string; unwrapJson?: boolean }[] = [
  { name: "allorigins", build: (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}` },
  { name: "allorigins/get", build: (u) => `https://api.allorigins.win/get?url=${encodeURIComponent(u)}`, unwrapJson: true },
  { name: "codetabs", build: (u) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}` },
  { name: "corsproxy", build: (u) => `https://corsproxy.io/?url=${encodeURIComponent(u)}` },
];

const withTimeout = async (url: string, ms = 14000): Promise<string> => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
};

/** شناسه یا آدرس استیم را استخراج می‌کند: id یا URL */
export function parseSteamRef(input: string): string | null {
  const t = (input || "").trim();
  if (/^\d{2,10}$/.test(t)) return t;
  const m = t.match(/\/app\/(\d+)/i) || t.match(/appdetails\?appids?=(\d+)/i) || t.match(/id=(\d+)/i);
  return m ? m[1] : null;
}

async function tryProxies(target: string, custom?: string): Promise<{ text: string; lane: string }[]> {
  const attempts: { name: string; url: string; unwrap?: boolean }[] = [];
  if (custom) attempts.push({ name: "پروکسی شما", url: custom.includes("{url}") ? custom.replace("{url}", encodeURIComponent(target)) : custom + encodeURIComponent(target) });
  attempts.push({ name: "مستقیم", url: target });
  for (const p of PROXIES) attempts.push({ name: p.name, url: p.build(target), unwrap: p.unwrapJson });

  const log: { text: string; lane: string }[] = [];
  for (const a of attempts) {
    try {
      let text = await withTimeout(a.url);
      if (a.unwrap) {
        try {
          text = JSON.parse(text)?.contents ?? text;
        } catch {
          /* متن خام */
        }
      }
      if (text && text.length > 40) return [{ text, lane: a.name }, ...log];
      log.push({ text: "", lane: a.name });
    } catch (e) {
      log.push({ text: "", lane: `${a.name}: ${e instanceof Error ? e.message.slice(0, 40) : "خطا"}` });
    }
  }
  throw Object.assign(new Error("هیچ مسیر مستقیمی به استیم باز نشد."), { steps: log });
}

const clean = (h: string) =>
  h
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

/** گرفتن اطلاعات از API و صفحهٔ فروشگاه استیم */
export async function fetchSteam(input: string, customProxy?: string): Promise<{ profile: SteamProfile; lanes: string[] }> {
  const appId = parseSteamRef(input);
  if (!appId) throw new Error("آدرس یا شناسهٔ استیم معتبر نیست. مثال: https://store.steampowered.com/app/1245620");

  const lanes: string[] = [];
  const api = await tryProxies(`https://store.steampowered.com/api/appdetails?appids=${appId}&l=english`, customProxy);
  lanes.push(`appdetails از طریق ${api[0].lane}`);
  const json = JSON.parse(api[0].text);
  const d = json?.[appId]?.data;
  if (!d) throw new Error("استیم برای این شناسه داده‌ای برنگرداند (احتمالاً اشتباه است).");

  const profile: SteamProfile = {
    appId,
    title: d.name || `App ${appId}`,
    tagline: clean(d.short_description || ""),
    genres: (d.genres || []).map((g: { description: string }) => g.description).filter((g: string) => g !== "Free To Play" || true),
    categories: (d.categories || []).map((c: { description: string }) => c.description),
    tags: [],
    releaseYear: d.release_date?.is_anticipated ? undefined : Number.parseInt(d.release_date?.date?.match(/\d{4}/)?.[0] || "0", 10) || undefined,
    price: d.is_free ? "رایگان" : d.price_overview?.final_formatted,
    developers: d.developers,
    cover: d.header_image,
    source: "steam-api" as MdaSource,
  };

  // برچسب‌های کاربران + خلاصهٔ بررسی‌ها (در صورت باز شدن مسیر)
  try {
    const page = await tryProxies(`https://store.steampowered.com/app/${appId}`, customProxy);
    const html = page[0].text;
    const glance = html.match(/glance_tags_popular[\s\S]{0,3000}/);
    if (glance) {
      profile.tags = [...glance[0].matchAll(/>\s*([^<>{}]{3,32})\s*</g)]
        .map((m) => m[1].trim())
        .filter((t) => /^[A-Za-z][A-Za-z &\-']+$/.test(t))
        .slice(0, 20);
      lanes.push(`برچسب‌های کاربر: ${profile.tags.length} مورد`);
    }
    if (!profile.tagline) {
      const sd = html.match(/<meta name="description" content="([^"]{20,400})/);
      if (sd) profile.tagline = clean(sd[1]);
    }
  } catch {
    lanes.push("صفحهٔ فروشگاه بسته ماند (برچسب‌ها از ژانرها ساخته می‌شود)");
  }

  if (!profile.tags.length) profile.tags = inferTagsFromText([profile.tagline, ...profile.genres, ...profile.categories].join(" "));

  try {
    const rv = await tryProxies(`https://store.steampowered.com/appreviewsonperform?appid=${appId}&json=1&language=english&num_per_page=10`, customProxy);
    const j = JSON.parse(rv[0].text);
    const s = j?.query_summary;
    if (s?.num_reviews) {
      profile.reviewSummary = `${s.percent_positive}% از ${s.num_reviews.toLocaleString("en-US")} بررسی مثبت (${s.review_score_desc})`;
      const texts = (j.recent_reviews || []).map((r: { review?: { vote_text?: string } }) => clean(r?.review?.vote_text || "")).filter((x: string) => x.length > 40);
      profile.reviewQuote = texts.slice(0, 2).map((t: string) => t.slice(0, 220)).join(" | ");
      profile.tags = [...new Set([...profile.tags, ...inferTagsFromText(texts.join(" "))])].slice(0, 24);
      lanes.push("بررسی‌های کاربران خوانده شد");
    }
  } catch {
    lanes.push("بررسی‌ها خوانده نشد");
  }

  return { profile, lanes };
}

/** تبدیل هر متن (توضیح بازی، نظرات، پست) به برچسب‌های قابل‌تطبیق */
export function inferTagsFromText(text: string): string[] {
  const t = (text || "").toLowerCase();
  const out: string[] = [];
  const known = [
    "Souls-like", "Roguelite", "Roguelike", "Metroidvania", "Open World", "Exploration", "Co-op", "PvP", "Competitive",
    "Multiplayer", "MMORPG", "Strategy", "Tactics", "Turn-Based", "Shooter", "FPS", "RPG", "Action RPG", "Platformer",
    "Puzzle", "Survival", "Crafting", "Base Building", "Automation", "City Builder", "Management", "Simulation",
    "Horror", "Atmospheric", "Story Rich", "Visual Novel", "Choices Matter", "Sandbox", "Procedural Generation",
    "Physics", "Deckbuilder", "Card Game", "Casual", "Relaxing", "Difficult", "Great Soundtrack", "Violent",
    "Cinematic", "VR", "Rhythm", "Character Customization", "Environmental Storytelling", "Social Deduction",
    "Farming Sim", "Life Sim", "Dark Fantasy", "Stealth", "Battle Royale", "Extraction Shooter", "Sandbox",
  ];
  for (const k of known) {
    const key = k.toLowerCase().replace(/-/g, " ");
    if (t.includes(k.toLowerCase()) || t.includes(key)) out.push(k);
  }
  const extra: [RegExp, string][] = [
    [/\b(difficult|punishing|brutal|hard)\b/, "Difficult"],
    [/\b(story|narrative|plot)\b/, "Story Rich"],
    [/\b(explore|exploration|secrets)\b/, "Exploration"],
    [/\b(loot|gear|items)\b/, "Loot"],
    [/\b(farm|crops|village)\b/, "Farming Sim"],
    [/\b(factory|conveyor|automate)\b/, "Automation"],
    [/\b(dark|grim|gothic)\b/, "Dark Fantasy"],
    [/\b(build|construct|base)\b/, "Building"],
    [/\b(mind|calm|cozy|relax)/, "Relaxing"],
    [/\b(team|guild|squad|party)\b/, "Team-Based"],
    [/\b(trade|market|economy)\b/, "Economy"],
  ];
  for (const [re, tag] of extra) if (re.test(t) && !out.includes(tag)) out.push(tag);
  return out;
}

/** چسباندن متن صفحهٔ استیم یا JSONِ appdetails */
export function parseSteamPaste(raw: string, titleHint?: string): SteamProfile {
  const text = raw.trim();
  if (!text) throw new Error("متنی چسبانده نشده است.");

  // ۱) JSON
  if (/[{}]/.test(text[0]) || text.includes('"detailed_description"') || text.includes('"short_description"')) {
    try {
      let j = JSON.parse(text);
      if (j.contents) j = JSON.parse(j.contents);
      const first = Object.keys(j).find((k) => /^\d+$/.test(k));
      const d = first ? j[first]?.data : j;
      if (d?.name) {
        const long = clean(d.detailed_description || d.about_the_game || "");
        return {
          title: d.name,
          tagline: clean(d.short_description || ""),
          genres: (d.genres || []).map((g: { description: string }) => g.description),
          categories: (d.categories || []).map((c: { description: string }) => c.description),
          tags: inferTagsFromText([long, d.short_description, ...(d.genres || [])].join(" ")),
          releaseYear: Number.parseInt(d.release_date?.date?.match(/\d{4}/)?.[0] || "0", 10) || undefined,
          developers: d.developers,
          source: "steam-paste",
        };
      }
    } catch {
      /* ادامه بده به حالت متنی */
    }
  }

  // ۲) متن صفحهٔ فروشگاه
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const title = titleHint || lines[0] || "بازی چسبانده‌شده";
  const tagBlock = text.match(/(?:Popular user-defined tags|برچسب‌های پرطرفدار)[\s\S]{0,400}?\n([\s\S]{0,300})/i);
  const tags = inferTagsFromText(text);
  if (tagBlock) {
    for (const t of tagBlock[1].split(/[,،\n•|]+/).map((x) => x.trim()).filter((x) => /^[A-Za-z][A-Za-z &\-']{2,26}$/.test(x)).slice(0, 14))
      if (!tags.includes(t)) tags.push(t);
  }
  const genreLine = text.match(/Genre:?\s*([^\n]{3,120})/i);
  return {
    title: title.replace(/\s*[—|-].*Steam.*/i, "").slice(0, 60),
    tagline: (lines.find((l) => l.length > 60 && l.length < 320) || "").slice(0, 300),
    genres: genreLine ? genreLine[1].split(/[,،]/).map((g) => g.trim()).filter(Boolean) : [],
    categories: [],
    tags: tags.slice(0, 22),
    reviewQuote: (lines.find((l) => l.length > 90 && /loved|great|best|boring|grind|addictive/i.test(l)) || "").slice(0, 240),
    source: "steam-paste",
  };
}

/** استفاده از پایگاه دانش داخلی، وقتی استیم باز نمی‌شود */
export function localProfile(name: string): SteamProfile | null {
  const q = name.trim().toLowerCase();
  const g = GAME_DB.find((x) => x.t.toLowerCase() === q) || GAME_DB.find((x) => x.t.toLowerCase().includes(q) && q.length > 2);
  if (!g) return null;
  return {
    title: g.t,
    tagline: g.hook,
    genres: g.g,
    categories: [],
    tags: g.tags,
    releaseYear: g.y,
    source: "local",
  };
}

export const faTags = (tags: string[]): string[] => tags.map((t) => TAG_FA[t] || t).slice(0, 14);
export { GAME_DB } from "@/data/games";
