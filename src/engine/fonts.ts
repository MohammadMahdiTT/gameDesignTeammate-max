import type { CustomFont, FontSettings } from "@/types";

/**
 * مدیر فونت سایت و سند خروجی.
 * ---------------------------------------------------------------
 * دو راه افزودن فونت:
 *   ۱) خانوادهٔ گوگل‌فونت (با نام انگلیسی) → لینک CSS تزریق می‌شود
 *   ۲) آپلود فایل TTF/OTF/WOFF2 → در IndexedDB ذخیره و با FontFace ثبت می‌شود
 * سپس هر «نقش» (متن / تیتر / لاتین) به یک خانواده وصل می‌شود و روی متغیرهای
 * CSS اپلیکیشن اعمال می‌گردد؛ چون سند خروجی از همان متغیرها استفاده می‌کند،
 * پیش‌نمایش و چاپ/PDF دقیقاً همان فونت را می‌دهند.
 */

export interface FontOption {
  family: string;
  label: string;
  spec: string; // چیزی که به Google Fonts داده می‌شود
  note?: string;
}

export const GOOGLE_FA: FontOption[] = [
  { family: "Vazirmatn", label: "وزیرمتن", spec: "Vazirmatn:wght@300;400;500;700;900", note: "پیش‌فرض — خوانا و مدرن" },
  { family: "Noto Kufi Arabic", label: "نوتو کوفی", spec: "Noto+Kufi+Arabic:wght@400;700", note: "هندسی، مناسب تیتر" },
  { family: "Noto Naskh Arabic", label: "نوتو نسخ", spec: "Noto+Naskh+Arabic:wght@400;700", note: "نسخ سنتی" },
  { family: "Cairo", label: "قاهره", spec: "Cairo:wght@400;700;900", note: "هندسی و نرم" },
  { family: "Almarai", label: "المرای", spec: "Almarai:wght@400;700;800", note: "رسمی و ساده" },
  { family: "Readex Pro", label: "ریدکس", spec: "Readex+Pro:wght@300;400;600", note: "مدرن، supports Arabic" },
  { family: "Lalezar", label: "لاله‌زار", spec: "Lalezar", note: "تیترِ نمایشی" },
  { family: "Markazi Text", label: "مرکزی", spec: "Markazi+Text:wght@400;600", note: "نستعلیق‌نما، برای نقل‌قول" },
  { family: "Amiri", label: "امیری", spec: "Amiri:wght@400;700", note: "نسخ کلاسیک" },
  { family: "Rakkas", label: "رقاص", spec: "Rakkas", note: "پوستر/تیتر" },
];

export const GOOGLE_EN: FontOption[] = [
  { family: "Chakra Petch", label: "Chakra Petch", spec: "Chakra Petch:wght@400;600;700", note: "تکنیکی/بازی — پیش‌فرض تیتر" },
  { family: "Space Grotesk", label: "Space Grotesk", spec: "Space Grotesk:wght@400;700", note: "مدرن" },
  { family: "JetBrains Mono", label: "JetBrains Mono", spec: "JetBrains Mono:wght@400;700", note: "کد و اعداد" },
  { family: "IBM Plex Mono", label: "IBM Plex Mono", spec: "IBM Plex Mono:wght@400;600", note: "دفتر فنی" },
  { family: "Orbitron", label: "Orbitron", spec: "Orbitron:wght@500;800", note: "ساینس‌فیکشن" },
  { family: "Bungee", label: "Bungee", spec: "Bungee", note: "آرکید/پوستر" },
  { family: "Press Start 2P", label: "Press Start 2P", spec: "Press Start 2P", note: "پیکسل — فقط تیتر کوچک" },
  { family: "Sora", label: "Sora", spec: "Sora:wght@400;700", note: "تمیز" },
  { family: "Archivo Black", label: "Archivo Black", spec: "Archivo Black", note: "تیتر سنگین" },
  { family: "Barlow Condensed", label: "Barlow Condensed", spec: "Barlow Condensed:wght@400;600", note: "فشرده برای جدول" },
  { family: "Gentium Book Plus", label: "Gentium Book", spec: "Gentium+Book+Plus:wght@400;700", note: "سریف برای بدنهٔ لاتین" },
];

/* ------------------------------------------------------- IndexedDB (فایل فونت) */
const DB = "lens-workshop-fonts";
const STORE = "files";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveFontFile(family: string, buf: ArrayBuffer): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(buf, family);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadFontFile(family: string): Promise<ArrayBuffer | null> {
  try {
    const db = await openDb();
    const buf = await new Promise<ArrayBuffer | null>((resolve) => {
      const rq = db.transaction(STORE, "readonly").objectStore(STORE).get(family);
      rq.onsuccess = () => resolve(rq.result ?? null);
      rq.onerror = () => resolve(null);
    });
    db.close();
    return buf;
  } catch {
    return null;
  }
}

export async function deleteFontFile(family: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(family);
      tx.oncomplete = () => resolve();
    });
    db.close();
  } catch {
    /* لازم نیست */
  }
}

/* ------------------------------------------------------- بارگذاری و اعمال */
const LINK_ID = "gf-dynamic";

export function loadGoogleFamilies(specs: string[]): void {
  const uniq = [...new Set(specs.filter(Boolean))];
  let link = document.getElementById(LINK_ID) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement("link");
    link.id = LINK_ID;
    link.rel = "stylesheet";
    document.head.appendChild(link);
  }
  if (!uniq.length) return;
  link.href = `https://fonts.googleapis.com/css2?${uniq.map((s) => `family=${s}`).join("&")}&display=swap`;
}

export async function registerCustomFont(f: CustomFont): Promise<boolean> {
  if (typeof FontFace === "undefined") return false;
  const buf = await loadFontFile(f.family);
  if (!buf) return false;
  try {
    const face = new FontFace(f.family, buf, { weight: f.weight || "400" });
    await face.load();
    (document as Document & { fonts: FontFaceSet }).fonts.add(face);
    return true;
  } catch {
    return false;
  }
}

export async function bootFonts(fs: FontSettings): Promise<void> {
  const specs = new Set<string>([...fs.google, ...GOOGLE_FA, ...GOOGLE_EN].map((o) => (typeof o === "string" ? o : o.spec)));
  loadGoogleFamilies([...specs]);
  for (const c of fs.custom) await registerCustomFont(c);
  applyFonts(fs);
}

export function applyFonts(fs: FontSettings): void {
  const r = document.documentElement.style;
  r.setProperty("--font-sans", `"${fs.body}", "Vazirmatn", ui-sans-serif, system-ui, sans-serif`);
  r.setProperty("--font-display", `"${fs.display}", "Vazirmatn", "Chakra Petch", sans-serif`);
  r.setProperty("--font-mono", `"${fs.latin}", "JetBrains Mono", ui-monospace, monospace`);
  r.setProperty("--font-latin", `"${fs.latin}", ui-monospace, monospace`);
  r.setProperty("--doc-scale", String(fs.scale || 1));
}

export const fontLabel = (fs: FontSettings, family: string): string => {
  const all = [...GOOGLE_FA, ...GOOGLE_EN];
  return all.find((o) => o.family === family)?.label ?? fs.custom.find((c) => c.family === family)?.label ?? family;
};
