import type { GameProject } from "@/types";
import { GAME_DB, type GameRef } from "@/data/games";
import type { SimilarGame } from "@/types";

const STOP = new Set([
  "و","در","به","از","با","که","را","این","آن","است","بود","شد","می","برای","هم","یک","تا","یا","اما","چون","اگر","هر","چه","خود","شود","کنم","می‌شود","بازی","بازیکن","هست","نیست","کند","بسازیم",
]);

function tokens(text: string): string[] {
  return (text || "")
    .replace(/[\n،.,؛:!؟()"'`\[\]{}\-_/]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 2 && !STOP.has(t));
}

/** کیسهٔ کلمات پروژه برای تطبیق */
export function projectCorpus(p: GameProject): Set<string> {
  const all = [
    p.title,
    p.logline,
    p.coreLoop,
    p.mechanics,
    p.story,
    p.aesthetics,
    p.technology,
    p.usp,
    p.risks,
    p.targetAge,
    p.regions,
    p.businessModel,
    p.genre.join(" "),
    p.tags.join(" "),
    p.references.join(" "),
    p.platforms.join(" "),
  ].join(" ");
  return new Set(tokens(all));
}

function hit(bag: Set<string>, needle: string): boolean {
  const n = needle.trim();
  if (!n) return false;
  if (bag.has(n)) return true;
  // تطبیق تقریبی برای واژه‌های فارسی با پسوند/پیشوند
  for (const t of bag) {
    if (n.length >= 4 && (t.includes(n) || n.includes(t))) return true;
  }
  return false;
}

/**
 * موتور محلیِ یافتن بازی‌های مشابه — کاملاً آفلاین.
 * خروجی: بازی‌های مرتب مرتب‌شده با امتیاز شباهت.
 */
export function findSimilarGames(p: GameProject, limit = 14): SimilarGame[] {
  const bag = projectCorpus(p);
  const genreSet = new Set(p.genre.map((g) => g.trim()).filter(Boolean));
  const refSet = new Set(p.references.map((r) => r.trim().toLowerCase()).filter(Boolean));

  const scored = GAME_DB.map((g: GameRef) => {
    const matchedGenres: string[] = [];
    let s = 0;

    for (const gen of g.g) {
      for (const pg of genreSet) {
        if (hit(new Set([pg]), gen) || hit(new Set([gen]), pg)) {
          matchedGenres.push(gen);
          s += 6;
          break;
        }
      }
    }
    const matchedTags: string[] = [];
    for (const t of g.tags) {
      if (hit(bag, t)) {
        matchedTags.push(t);
        s += 2.5;
      }
    }
    for (const tag of g.g) if (hit(bag, tag) && !matchedTags.includes(tag)) matchedTags.push(tag);

    const titleHit = [...refSet].some((r) => g.t.toLowerCase().includes(r) || r.includes(g.t.toLowerCase()));
    if (titleHit) s += 12;

    const platformHit = p.platforms.some((pl) => g.p.toLowerCase().includes(pl === "pc" ? "pc" : pl));
    if (platformHit) s += 1.5;

    const score = Math.max(0, Math.min(100, Math.round(s * 3.2)));
    return { g, score, matchedGenres, matchedTags, titleHit };
  });

  const top = scored
    .filter((x) => x.score > 12)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  if (!top.length) {
    // پروفایل کم‌محتوا: پیشنهادهای ژانری عمومی
    return GAME_DB.slice(0, 6).map((g) => ({
      title: g.t,
      year: g.y,
      platform: g.p,
      genre: g.g,
      why: "پروفایل بازی هنوز کم‌محتواست؛ این‌ها نقاط شروع خوبی برای مقایسه‌اند.",
      takeaway: g.lesson,
      score: 20,
      source: "local" as const,
    }));
  }

  return top.map(({ g, score, matchedGenres, matchedTags, titleHit }) => {
    const parts: string[] = [];
    if (matchedGenres.length) parts.push(`هم‌ژانر در ${matchedGenres.slice(0, 2).join(" و ")}`);
    if (matchedTags.length) parts.push(`اشتراک کلیدواژه‌ها: ${matchedTags.slice(0, 5).join("، ")}`);
    if (titleHit) parts.push("خودتان به‌عنوان مرجع نامش را آورده‌اید");
    if (!parts.length) parts.push("نزدیک‌ترین بازی‌ها از نظر حس و مکانیک");

    return {
      title: g.t,
      year: g.y,
      platform: g.p,
      genre: g.g,
      why: parts.join(" · ") + " — " + g.hook,
      takeaway: g.lesson,
      score,
      source: "local" as const,
    };
  });
}

/** پیشنهاد کوتاه تمایز نسبت به نزدیک‌ترین بازی */
export function differentiationNote(games: SimilarGame[]): string {
  if (!games.length) return "برای پیدا کردن رقیب‌ها، ژانر و کلیدواژه‌های بیشتری در پروفایل بنویسید.";
  const top = games[0];
  if (top.score > 78)
    return `هشدار: شباهت شما به «${top.title}» زیاد است (${top.score}٪). تمایز خود را در یک جملهٔ مشخص بنویسید؛ در غیر این صورت در بازاریابی «نسخهٔ مشابه» خواهید بود.`;
  if (top.score > 55)
    return `«${top.title}» مرجع اصلی شماست (${top.score}٪). از نقطهٔ تمایزش غافل نشوید: ${top.takeaway}`;
  return `فضای رقابتی نسبتاً باز است؛ مرجع اصلی «${top.title}» تنها ${top.score}٪ شباهت دارد.`;
}
