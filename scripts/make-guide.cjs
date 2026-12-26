/**
 * سازنده‌ی PDF راهنمای فارسی «کارگاه لنزها»
 * ------------------------------------------------------------
 * اجرا:  node scripts/make-guide.cjs
 * خروجی: public/guide-fa.pdf
 *
 * توسعه: محتوا در ثابت PAGES پایین فایل است؛ کافی است متن یا یک گام
 * جدید اضافه کنید. طراحی با استایل‌های تعریف‌شده در STYLES کنترل می‌شود.
 *
 * نکته: در متن از ایموجی و از ترکیب «ه‌ی» استفاده نشده، چون فونت TTF
 * ایموجی ندارد و ترکیب نشانه در برخی استخراج‌کننده‌ها به‌هم می‌ریزد.
 */

const fs = require("fs");
const path = require("path");
const React = require("react");
const {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  renderToBuffer,
} = require("@react-pdf/renderer");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "public", "guide-fa.pdf");

/* ------------------------------------------------------------------ فونت */
Font.register({
  family: "Vazir",
  fonts: [
    { src: path.join(__dirname, "fonts", "Vazirmatn-Regular.ttf") },
    { src: path.join(__dirname, "fonts", "Vazirmatn-Bold.ttf"), fontWeight: 700 },
    { src: path.join(__dirname, "fonts", "Vazirmatn-ExtraBold.ttf"), fontWeight: 800 },
    { src: path.join(__dirname, "fonts", "Vazirmatn-Black.ttf"), fontWeight: 900 },
  ],
});

/* ------------------------------------------------------------------ رنگ‌ها */
const C = {
  ink: "#0B0F1F",
  ink2: "#151B36",
  violet: "#7C5CFF",
  violetDark: "#4A2FD6",
  violetSoft: "#F1EDFF",
  teal: "#21E0C0",
  tealSoft: "#E6FAF6",
  pink: "#FF4D9D",
  gold: "#FFC65C",
  goldSoft: "#FFF7E6",
  text: "#2A3149",
  muted: "#69718C",
  line: "#E4E7F0",
  white: "#FFFFFF",
};

/* --------------------------------------------------------------- ابزارها */
const fa = (s) => String(s).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]);
const e = React.createElement;

/* ------------------------------------------------------------------ استایل */
const STYLES = StyleSheet.create({
  /* صفحه‌ی محتوا */
  page: {
    fontFamily: "Vazir",
    fontSize: 10,
    color: C.text,
    lineHeight: 1.75,
    paddingTop: 38,
    paddingBottom: 56,
    paddingHorizontal: 44,
  },
  pageDark: {
    backgroundColor: C.ink,
    color: C.white,
    paddingTop: 0,
    paddingBottom: 0,
  },

  /* سرصفحه و پاصفحه */
  runningHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  runningTitle: { fontSize: 8.5, color: C.muted },
  runningBrand: { fontSize: 8.5, color: C.violet, fontWeight: 700 },
  footer: {
    position: "absolute",
    bottom: 22,
    left: 44,
    right: 44,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: C.line,
    fontSize: 8,
    color: C.muted,
  },

  /* عنوان بخش */
  section: { flexDirection: "row", alignItems: "center", marginBottom: 10, marginTop: 4 },
  sectionBar: { width: 5, height: 17, backgroundColor: C.violet, borderRadius: 3, marginLeft: 8 },
  sectionTitle: { fontSize: 14.5, fontWeight: 800, color: C.ink },
  sectionHint: { fontSize: 8.8, color: C.muted, marginTop: -4, marginBottom: 9, marginLeft: 13 },

  /* کارت گام */
  step: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 10,
    padding: 12,
    marginBottom: 9,
    backgroundColor: C.white,
  },
  stepHead: { flexDirection: "row", alignItems: "center", marginBottom: 5 },
  stepNum: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: C.violet,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  stepNumText: { color: C.white, fontWeight: 800, fontSize: 12 },
  stepTitle: { fontSize: 12, fontWeight: 800, color: C.ink, flex: 1 },

  /* فهرست نقطه‌ای */
  bullet: { flexDirection: "row", marginBottom: 2, marginLeft: 4 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.teal, marginTop: 8, marginLeft: 7 },
  bulletText: { flex: 1, fontSize: 9.9 },
  strong: { fontWeight: 700, color: C.ink },

  /* جعبه‌ی نکته */
  note: {
    marginTop: 6,
    backgroundColor: C.violetSoft,
    borderRadius: 7,
    borderRightWidth: 3,
    borderRightColor: C.violet,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  noteTitle: { fontSize: 9, fontWeight: 700, color: C.violetDark, marginBottom: 1 },
  noteText: { fontSize: 9.6, color: "#3A3462" },

  /* جعبه‌ی هشدار */
  warn: {
    marginTop: 6,
    backgroundColor: C.goldSoft,
    borderRadius: 7,
    borderRightWidth: 3,
    borderRightColor: C.gold,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },

  /* جدول */
  table: { borderWidth: 1, borderColor: C.line, borderRadius: 9, overflow: "hidden" },
  tHead: { flexDirection: "row", backgroundColor: C.ink, paddingVertical: 7, paddingHorizontal: 10 },
  tHeadText: { color: C.white, fontSize: 9.5, fontWeight: 700 },
  tRow: { flexDirection: "row", paddingVertical: 6, paddingHorizontal: 10, borderTopWidth: 1, borderTopColor: C.line },
  tCellA: { flex: 1.15, fontSize: 9.6, fontWeight: 700, color: C.ink },
  tCellB: { flex: 1, fontSize: 9.6, color: C.text },

  /* چیپ‌ها */
  chips: { flexDirection: "row", flexWrap: "wrap", marginTop: 10 },
  chip: {
    backgroundColor: C.violetSoft,
    color: C.violetDark,
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 9,
    fontSize: 9.2,
    fontWeight: 700,
    margin: 3,
  },

  /* جلد */
  cover: { backgroundColor: C.ink, color: C.white, padding: 52, position: "relative" },
  coverLabel: { color: C.teal, fontSize: 10, letterSpacing: 1 },
  coverTitle: { fontSize: 40, fontWeight: 900, color: C.white, marginTop: 10 },
  coverBar: { width: 84, height: 6, borderRadius: 3, backgroundColor: C.violet, marginTop: 14 },
  coverSub: { fontSize: 13, color: "#C3C9E4", marginTop: 16, lineHeight: 2 },
  coverCard: {
    marginTop: 26,
    backgroundColor: C.ink2,
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: "#2B3260",
  },
  coverCardTitle: { color: C.teal, fontSize: 9.5, fontWeight: 700, marginBottom: 6 },
  coverFoot: {
    position: "absolute",
    bottom: 34,
    left: 52,
    right: 52,
    fontSize: 8.5,
    color: "#7A83A8",
    borderTopWidth: 1,
    borderTopColor: "#232A4E",
    paddingTop: 10,
  },
});

/* ------------------------------------------------------- اجزای کوچک و قابل استفاده‌ی مجدد */
const Row = ({ children, style }) => e(View, { style }, children);

const Bullet = ({ children }) =>
  e(Row, { style: STYLES.bullet }, [
    e(View, { key: "d", style: STYLES.dot }),
    e(Text, { key: "t", style: STYLES.bulletText }, children),
  ]);

const B = (s) => e(Text, { style: STYLES.strong }, s);
const T = (s) => e(Text, null, s);

const Note = ({ title = "نکته", children, kind = "info" }) =>
  e(View, { style: kind === "warn" ? STYLES.warn : STYLES.note }, [
    e(Text, { style: STYLES.noteTitle }, title),
    e(Text, { style: STYLES.noteText }, children),
  ]);

const Step = ({ n, title, bullets, note, noteKind, noteTitle }) =>
  e(View, { style: STYLES.step }, [
    e(Row, { style: STYLES.stepHead }, [
      e(View, { style: STYLES.stepNum }, e(Text, { style: STYLES.stepNumText }, fa(n))),
      e(Text, { style: STYLES.stepTitle }, title),
    ]),
    ...bullets.map((b, i) => e(Bullet, { key: i, children: b })),
    note ? e(Note, { kind: noteKind, title: noteTitle, children: note }) : null,
  ]);

const Section = ({ title, hint, children }) =>
  e(View, null, [
    e(Row, { style: STYLES.section }, [
      e(View, { style: STYLES.sectionBar }),
      e(Text, { style: STYLES.sectionTitle }, title),
    ]),
    hint ? e(Text, { style: STYLES.sectionHint }, hint) : null,
    children,
  ]);

const Head = ({ label }) =>
  e(Row, { style: STYLES.runningHead }, [
    e(Text, { style: STYLES.runningBrand }, "کارگاه لنزها"),
    e(Text, { style: STYLES.runningTitle }, label),
  ]);

const Foot = ({ page }) =>
  e(Row, { style: STYLES.footer }, [
    e(Text, null, "راهنمای استفاده · نسخه‌ی ۱٫۰"),
    e(Text, null, `صفحه ${fa(page)}`),
  ]);

/* --------------------------------------------------------------- جدول */
const Table = ({ head, rows }) =>
  e(View, { style: STYLES.table }, [
    e(Row, { style: STYLES.tHead }, [
      e(Text, { style: [STYLES.tHeadText, { flex: 1 }] }, head[0]),
      e(Text, { style: [STYLES.tHeadText, { flex: 1 }] }, head[1]),
    ]),
    ...rows.map((r, i) =>
      e(Row, { key: i, style: STYLES.tRow, wrap: false }, [
        e(Text, { style: STYLES.tCellA }, r[0]),
        e(Text, { style: STYLES.tCellB }, r[1]),
      ]),
    ),
  ]);

/* --------------------------------------------------------------- جلد */
const Cover = () =>
  e(Page, { size: "A4", style: [STYLES.page, STYLES.pageDark] }, [
    /* نقش تاس در پس‌زمینه */
    e(View, {
      style: { position: "absolute", top: 0, right: 0, width: 190, height: 190, opacity: 0.16 },
    },
      Array.from({ length: 25 }).map((_, i) =>
        e(View, {
          key: i,
          style: {
            position: "absolute",
            top: 14 + Math.floor(i / 5) * 36,
            left: 14 + (i % 5) * 36,
            width: 20,
            height: 20,
            borderRadius: 6,
            backgroundColor: [C.violet, C.teal, C.pink, C.gold][i % 4],
          },
        }),
      ),
    ),
    e(View, { style: { position: "absolute", bottom: 0, left: 0, right: 0, height: 6, backgroundColor: C.violet } }),
    e(View, { style: { padding: 52, paddingTop: 92 } }, [
      e(Text, { style: STYLES.coverLabel }, "BOOK OF LENSES · GAME DESIGN TOOLKIT"),
      e(Text, { style: STYLES.coverTitle }, "کارگاه لنزها"),
      e(View, { style: STYLES.coverBar }),
      e(Text, { style: STYLES.coverSub }, [
        "راهنمای گام‌به‌گام استفاده از سایت و مدل تحلیل — ",
        "بر پایه‌ی ۱۰۰ لنز کتاب The Art of Game Design نوشته‌ی Jesse Schell",
      ]),
      e(View, { style: STYLES.coverCard }, [
        e(Text, { style: STYLES.coverCardTitle }, "در این کتابچه"),
        ...[
          "گام‌های ۱ تا ۹: از تعریف بازی تا سند MDA",
          "استودیو MDA: بازطراحی یک بازی با نسبت ۷۰/۳۰ و حلقهٔ اصلی",
          "افزودن فونت فارسی و لاتین دلخواه به سایت و سند",
          "جدول میان‌برها: برای هر کار، به کدام بخش بروید",
          "ده زاویه‌ی نگاه مدل، در یک نگاه",
          "پرسش‌های پرتکرار و عیب‌یابی سریع",
        ].map((s, i) => e(Bullet, { key: i, children: [B("— "), T(s)] })),
      ]),
      e(View, { style: STYLES.chips }, [
        ["پروفایل بازی", C.violetSoft, C.violetDark],
        ["بازی‌های مشابه", C.tealSoft, "#0E7A68"],
        ["مخاطب و داده‌ی شما", "#FFEAF3", "#A81F5F"],
        ["۱۰۰ لنز", C.goldSoft, "#8A6210"],
        ["۱۰ زاویه‌ی نگاه", C.violetSoft, C.violetDark],
      ].map(([label]) => e(Text, { key: label, style: STYLES.chip }, label))),
    ]),
    e(View, { style: STYLES.coverFoot }, [
      e(Text, null, "این ابزار بدون سرور کار می‌کند؛ همه‌ی داده‌ی شما در مرورگر خودتان ذخیره می‌شود."),
      e(Text, null, "نسخه‌ی ۱٫۰"),
    ]),
  ]);

/* --------------------------------------------------------------- محتوا */
const stepsPage1 = [
  {
    n: 1,
    title: "شروع: سایت را باز کنید",
    bullets: [
      [T("سایت را باز کنید. نه ثبت‌نام لازم است، نه نصب، نه سرور."), T(" صفحه‌ی نخست، "), B("داشبورد"), T(" است.")],
      [B("ذخیره‌سازی خودکار است: "), T("هر چیزی بنویسید، در مرورگر همان دستگاه ذخیره می‌شود و با بستن صفحه از بین نمی‌رود.")],
      [T("برای جابه‌جایی بین گوشی و لپ‌تاپ، از "), B("تنظیمات ← پشتیبان‌گیری"), T(" یک فایل JSON بگیرید و در دستگاه دیگر بازیابی کنید.")],
    ],
    note: "اول بخش «پروفایل بازی» را پر کنید. کیفیت تحلیل‌ها، بازی‌های مشابه و پیشنهادها مستقیماً به همین داده وابسته است.",
  },
  {
    n: 2,
    title: "تعریف بازی: پروفایل بازی",
    bullets: [
      [T("دکمه‌ی "), B("بارگذاری نمونه"), T(" را بزنید تا یک نمونه‌ی کامل ببینید؛ بعد آن را با داده‌ی خودتان جایگزین کنید.")],
      [T("چهار فیلد مهم‌تر از همه: "), B("توضیح یک‌خطی"), T("، "), B("حلقه‌ی اصلی گیم‌پلی"), T("، "), B("مکانیک‌های کلیدی"), T(" و "), B("امضای بازی"), T(" (چیزی که فقط بازی شما دارد).")],
      [T("ژانر، برچسب و بازی مرجع را با کلید Enter جدا کنید. "), B("برچسب‌ها"), T(" همان چیزی هستند که موتور تحلیل داخلی با آن‌ها لنزها را می‌سنجد.")],
      [T("نوار بالای صفحه نشان می‌دهد پروفایل چقدر کامل شده است؛ زیر آن، سطح طراحی شما (XP) نوشته شده است.")],
    ],
    note: "مکانیک‌ها را با فعل توصیف کنید: «بازیکن این کار را می‌کند و آن اتفاق می‌افتد». اگر نتوانستید، مکانیک هنوز نهایی نشده است.",
    noteKind: "warn",
    noteTitle: "قاعده‌ی کوچک",
  },
  {
    n: 3,
    title: "پیدا کردن بازی‌های مشابه",
    bullets: [
      [T("به بخش "), B("بازی‌های مشابه"), T(" بروید. موتور داخلی پروفایل شما را با بیش از ۹۰ بازی مرجع مقایسه می‌کند و میزان شباهت را نشان می‌دهد.")],
      [T("جعبه‌ی "), B("تحلیل تمایز"), T(" می‌گوید چقدر شبیه رقیب اصلی‌تان هستید — اگر شباهت زیاد باشد، هشدار می‌دهد.")],
      [T("با "), B("افزودن به مراجع"), T(" هر بازی را به پروفایل برگردانید تا تحلیل‌های بعدی دقیق‌تر شود.")],
      [T("برای تحلیل هوشمند: "), B("پیدا کردن با هوش مصنوعی"), T(" (نیازمند کلید) یا "), B("کپی پرامپت"), T(" و پیست کردن در هر چت‌بات.")],
    ],
    note: "برای هر بازی مشابه یک جمله یادداشت کنید: «چه چیزی را از آن برمی‌دارم و چه چیزی را عمداً کنار می‌گذارم». این جمله، خندق رقابتی شماست.",
  },
];

const stepsPage2 = [
  {
    n: 4,
    title: "مخاطب و داده‌های خودتان",
    bullets: [
      [T("در بخش "), B("مخاطبان"), T("، قطعه‌های پیش‌فرض را ویرایش کنید یا با "), B("قطعه‌ی جدید"), T(" یکی بسازید.")],
      [T("برای هر قطعه: "), B("سهم (٪)"), T("، بازه‌ی سنی، پلتفرم، سطح مهارت، ریتم نشست و انگیزه‌های بازی‌کردن.")],
      [B("مهم‌ترین کادر، «دیتای خودتان» است: "), T("نتایج پلی‌تست، نظرسنجی، گفت‌وگوهای دیسکورد، آمار توییچ. تحلیل لنزها با همین داده سنجیده می‌شود.")],
      [T("کادر "), B("منبع داده"), T(" را پر کنید تا بعداً بدانید هر عدد از کجا آمده است.")],
    ],
    note: "بهتر است مجموع سهم قطعه‌ها ۱۰۰٪ شود. سهم‌ها اولویت تصمیم‌های شما را تعیین می‌کنند: مخاطب بزرگ‌تر، رأی بیشتر.",
  },
  {
    n: 5,
    title: "آشنایی با ۱۰۰ لنز",
    bullets: [
      [T("بخش "), B("۱۰۰ لنز"), T(" یک کارت برای هر لنز دارد: شماره، نام فارسی و انگلیسی، چند بند توضیح و پرسش‌های خود لنز.")],
      [T("جست‌وجو بر اساس نام، شماره یا موضوع؛ فیلتر بر اساس "), B("فصل کتاب"), T(" و "), B("وضعیت"), T(" (بررسی‌نشده، ریسک، قوت).")],
      [T("دکمه‌ی "), B("لنز تصادفی"), T(" برای وقتی است که گیر کرده‌اید و می‌خواهید از زاویه‌ای تازه نگاه کنید.")],
      [T("روی هر کارت کلیک کنید تا وارد "), B("کارگاه تحلیل"), T(" شوید.")],
    ],
    note: "کارت‌ها فقط یادآور هستند؛ تحلیل واقعی در کارگاه انجام می‌شود و به پروفایل و مخاطب شما وصل است.",
  },
  {
    n: 6,
    title: "تحلیل یک لنز روی ایده‌ی خودتان",
    bullets: [
      [T("در کارگاه، بالای صفحه کارت لنز (توضیح + پرسش‌ها) است، بعد "), B("انتخاب زاویه‌ی نگاه"), T("، بعد دکمه‌های تحلیل.")],
      [B("تحلیل با موتور داخلی: "), T("آفلاین، بدون کلید، نتیجه‌ی ساختاریافته و قابل بازتولید. نمره بین ۰ تا ۱۰۰ می‌دهد.")],
      [B("تحلیل با مدل زبانی: "), T("عمیق‌تر و روان‌تر؛ به کلید API نیاز دارد (گام ۷).")],
      [T("نتیجه را در "), B("یادداشت شما"), T(" تکمیل کنید — جواب‌های خودتان به پرسش‌های لنز، ارزشمندترین بخش این ابزار است.")],
      [T("همین لنز را با چند زاویه‌ی دیگر تکرار کنید و در "), B("همین لنز از زوایای دیگر"), T(" مقایسه کنید.")],
    ],
    note: "با دکمه‌های لنز قبلی/بعدی، بدون برگشتن به فهرست، کل کتاب را ورق بزنید.",
  },
];

const stepsPage3 = [
  {
    n: 7,
    title: "اتصال مدل زبانی (اختیاری)",
    bullets: [
      [T("به "), B("تنظیمات"), T(" بروید و یک سرویس انتخاب کنید. پیشنهاد: "), B("OpenRouter"), T(" (یک کلید، ده‌ها مدل) یا "), B("Gemini"), T(" (رایگان).")],
      [T("کلید API را وارد کنید، نام مدل را بگذارید و "), B("تست اتصال"), T(" را بزنید تا مطمئن شوید کار می‌کند.")],
      [B("کلید شما فقط در مرورگر خودتان ذخیره می‌شود؛"), T(" نه در کد، نه در خروجی build، نه روی هیچ سروری.")],
      [T("برای اجرای مدل روی لپ‌تاپ خودتان، "), B("Ollama"), T(" را انتخاب کنید (کلید لازم ندارد).")],
    ],
    note: "راه بدون کلید: در هر بخش دکمه‌ی «کپی پرامپت» پرامپت آماده‌ی حرفه‌ای (پروفایل + مخاطب + لنز + زاویه) را می‌دهد؛ آن را در ChatGPT / Gemini / Claude پیست کنید و نتیجه را در یادداشت لنز ذخیره کنید.",
    noteKind: "warn",
    noteTitle: "بدون کلید هم کار می‌کند",
  },
  {
    n: 8,
    title: "گزارش و خروجی گرفتن",
    bullets: [
      [T("بخش "), B("گزارش"), T(" شامل: نمره‌ی سلامت طراحی، لنزهای ریسکی، قوت‌ها و نقشه‌ی پوشش ۱۰۰ لنز.")],
      [B("خروجی Markdown"), T(" برای مستندات تیم و اشتراک‌گذاری؛ شامل جدول کامل ۱۰۰ لنز با یادداشت‌های شما.")],
      [B("خروجی JSON"), T(" برای پشتیبان‌گیری کامل یا انتقال به دستگاه دیگر.")],
      [T("دکمه‌ی "), B("گزارش هوشمند"), T(" گزارش تحلیلی کامل می‌نویسد (نیازمند کلید API).")],
    ],
    note: "پیش از جلسه‌ی تیم، خروجی Markdown را بگیرید و سه ریسک اول را با تیم مرور کنید. این گزارش، دستور جلسه‌ی خوبی می‌سازد.",
  },
];

const shortcuts = [
  ["پر کردن اطلاعات بازی", "پروفایل بازی"],
  ["دیدن رقبا و جای خالی بازار", "بازی‌های مشابه"],
  ["افزودن داده‌ی پلی‌تست و نظرسنجی", "مخاطبان"],
  ["یادآوری اینکه هر لنز برای چیست", "۱۰۰ لنز"],
  ["تحلیل ایده از یک زاویه", "کارگاه تحلیل"],
  ["کلید API، لنز سفارشی، پشتیبان‌گیری", "تنظیمات"],
  ["نمره‌ی سلامت و خروجی نهایی", "گزارش"],
];

const perspectives = [
  ["خوشبین", "فرصت‌ها را بزرگ می‌کند و راه‌های موفقیت را نشان می‌دهد"],
  ["بدبین (تیم سرخ)", "بی‌رحم‌ترین منتقد؛ همه‌ی راه‌های شکست را فهرست می‌کند"],
  ["بازیکن سخت‌گیر", "عمق مکانیک، تعادل و تکرارپذیری را می‌سنجد"],
  ["تازه‌وارد کم‌حوصله", "پنج دقیقه وقت دارد؛ سردرگمی در دقیقه‌ی اول را می‌بیند"],
  ["مدیر تولید", "زمان، بودجه، ریسک و ترتیب ساخت را می‌سنجد"],
  ["ناشر و سرمایه‌گذار", "بازار، رقبا و بازگشت سرمایه را می‌بیند"],
  ["منتقد", "اصالت، لحن و یکپارچگی هنری را می‌سنجد"],
  ["روان‌شناس بازی", "انگیزه، لذت، جریان و خطر وابستگی را تحلیل می‌کند"],
  ["استودیوی رقیب", "می‌گوید چه چیزی را کپی و چه چیزی را بهتر می‌کند"],
  ["آینده‌نگر", "بازی را در زمان انتشار می‌بیند، نه امروز"],
];

const faq = [
  ["داده‌های من کجا ذخیره می‌شود؟", "در حافظه‌ی مرورگر همان دستگاه (localStorage). هیچ سرور و دیتابیسی در کار نیست."],
  ["بدون اینترنت کار می‌کند؟", "بله. همه‌ی بخش‌ها آفلاین کار می‌کنند؛ فقط درخواست به مدل زبانی اینترنت می‌خواهد."],
  ["کلید API من لو می‌رود؟", "کلید در کد و خروجی build وجود ندارد و فقط در مرورگر خودتان ذخیره می‌شود."],
  ["بین گوشی و لپ‌تاپ چطور جابه‌جا شوم؟", "تنظیمات ← پشتیبان‌گیری، فایل JSON را در دستگاه دیگر بازیابی کنید."],
  ["می‌توانم لنز خودم را اضافه کنم؟", "بله؛ تنظیمات ← لنز سفارشی. لنز شما در همه‌ی بخش‌ها مثل لنزهای کتاب رفتار می‌کند."],
];

/* --------------------------------------------------------------- ساخت سند */
const RULES_BLOCK = Section({
        title: "سه قانون کار",
        children: e(View, { style: { flexDirection: "row", marginTop: 4 } }, [
          ["۱", "هر روز یک لنز", "بهتر از ده لنز در آخر هفته؛ تصمیم‌ها فرصت رسیدن پیدا می‌کنند."],
          ["۲", "حرف بازیکن، نه حرف شما", "پلی‌تست منظم داشته باشید و نتیجه را در «دیتای خودتان» ثبت کنید."],
          ["۳", "تصمیم را بنویسید", "یادداشت لنز را خالی نگذارید؛ حافظه‌ی تیم کوتاه‌تر از چیزی است که فکر می‌کنید."],
        ].map(([n, t, d]) =>
          e(View, {
            key: n,
            style: {
              flex: 1,
              borderWidth: 1,
              borderColor: C.line,
              borderRadius: 9,
              padding: 11,
              margin: 3,
              backgroundColor: n === "۱" ? C.violetSoft : n === "۲" ? C.tealSoft : C.goldSoft,
            },
          }, [
            e(Text, { style: { fontSize: 16, fontWeight: 900, color: C.violet } }, fa(n)),
            e(Text, { style: { fontSize: 10.5, fontWeight: 800, color: C.ink, marginTop: 3 } }, t),
            e(Text, { style: { fontSize: 9, color: C.text, marginTop: 3 } }, d),
          ]),
        )),
      });


const STEP_PAGES = [
  {
    page: 2,
    label: "شروع و تعریف بازی",
    title: "مسیر هشت‌گامی تا گزارش نهایی",
    hint: "هر گام چند دقیقه وقت می‌گیرد. لازم نیست همه را یک‌جا انجام دهید.",
    steps: [stepsPage1[0], stepsPage1[1]],
  },
  {
    page: 3,
    label: "رقبا و مخاطب",
    title: "بازی‌های مشابه و داده‌ی مخاطب",
    hint: "اینجا ایده‌ی شما با بازار و با بازیکن واقعی روبرو می‌شود.",
    steps: [stepsPage1[2], stepsPage2[0]],
  },
  {
    page: 4,
    label: "لنزها و تحلیل",
    title: "از کارت لنز تا تحلیل واقعی",
    hint: "کارت‌ها یادآور هستند؛ تحلیل در کارگاه و روی داده‌ی شما انجام می‌شود.",
    steps: [stepsPage2[1], stepsPage2[2]],
  },
  {
    page: 5,
    label: "مدل زبانی و خروجی",
    title: "اتصال مدل و گرفتن خروجی",
    hint: "کلید اختیاری است؛ بدون کلید هم می‌توانید با «کپی پرامپت» کار کنید.",
    steps: [stepsPage3[0], stepsPage3[1]],
  },
];

const doc = e(
  Document,
  {
    title: "راهنمای کارگاه لنزها",
    author: "Lens Workshop",
    subject: "راهنمای استفاده از ابزار طراحی بازی",
    language: "fa-IR",
  },
  [
    Cover(),

    /* صفحات گام‌ها */
    ...STEP_PAGES.map((sp) =>
      e(Page, { key: sp.page, size: "A4", style: STYLES.page }, [
        e(Head, { label: sp.label }),
        Section({
          title: sp.title,
          hint: sp.hint,
          children: sp.steps.map((st) => e(Step, { key: st.n, ...st })),
        }),
        Foot({ page: sp.page }),
      ]),
    ),

    /* صفحه‌ی ۶: استودیو MDA و فونت‌ها */
    e(Page, { size: "A4", style: STYLES.page }, [
      e(Head, { label: "بازطراحی با چارچوب MDA" }),
      Section({
        title: "گام ۹ · استودیو MDA",
        hint: "نام یا آدرس یک بازی را می‌دهید؛ سند MDA یک بازی جدید ساخته می‌شود: ۷۰٪ اقتباس از همان بازی، ۳۰٪ خلاقیت.",
        children: e(View, null, [
          e(Bullet, { children: [B("۱. ورودی: "), T("لینک صفحهٔ استیم یا App ID را بدهید. اگر استیم باز نشد، متن صفحه را کپی و در مسیر «چسباندن متن» بگذارید؛ یا بازی را از پایگاه داخلی انتخاب کنید.")] }),
          e(Bullet, { children: [B("۲. ترکیب: "), T("نوار را روی ۷۰/۳۰ بگذارید. شمارندهٔ بالای سند نشان می‌دهد چند قلم اقتباس و چند قلم خلاقیت است.")] }),
          e(Bullet, { children: [B("۳. بذر: "), T("با دکمهٔ تاس، بذر را عوض کنید تا نسخه‌های تازه‌ای از همان بازی مرجع بگیرید.")] }),
          e(Bullet, { children: [B("۴. سند: "), T("هویت، پنج استتیک، نه داینامیک، دوازده مکانیک، نمودار حلقهٔ اصلی، خلأهای ۳۰٪، ریسک‌ها، پرسش‌های باز و پروتوتایپ هفت‌روزه.")] }),
          e(Bullet, { children: [B("۵. استفاده: "), T("«حلقه را در پروفایل بگذار» آن را به بازی خودتان وصل می‌کند؛ «کپی Markdown»، «دانلود .md» و «چاپ / PDF» خروجی مرتب می‌دهند.")] }),
        ]),
      }),
      Section({
        title: "فونت فارسی و لاتین خودتان",
        hint: "بخش «فونت‌ها» روی رابط سایت، پیش‌نمایش سند و خروجی چاپی اثر می‌گذارد.",
        children: e(View, null, [
          e(Bullet, { children: [T("سه نقش دارد: متن فارسی، تیترها، و حروف لاتین/اعداد. هر خانوادهٔ گوگل‌فونت با یک کلیک بارگذاری و اعمال می‌شود.")] }),
          e(Bullet, { children: [T("اگر فونت خودتان را دارید، فایل TTF / OTF / WOFF2 را آپلود کنید؛ فقط در همان مرورگر ذخیره می‌شود.")] }),
          e(Bullet, { children: [T("اندازهٔ متن سند و حالت «کاغذ طراحی» را تنظیم کنید؛ پیش‌نمایش و چاپ دقیقاً همان را می‌دهند.")] }),
        ]),
      }),
      Foot({ page: 6 }),
    ]),

    /* صفحه‌ی ۶: میان‌برها + سه قانون کار */
    e(Page, { size: "A4", style: STYLES.page }, [
      e(Head, { label: "مرجع سریع" }),
      Section({
        title: "میان‌برها",
        hint: "برای هر کار، کدام بخش را باز کنید.",
        children: Table({ head: ["می‌خواهم…", "به این بخش بروید"], rows: shortcuts }),
      }),
      RULES_BLOCK,
      Foot({ page: 7 }),
    ]),

    /* صفحه‌ی ۷: ده زاویه‌ی نگاه */
    e(Page, { size: "A4", style: STYLES.page }, [
      e(Head, { label: "مرجع سریع" }),
      Section({
        title: "ده زاویه‌ی نگاه، در یک نگاه",
        hint: "در کارگاه تحلیل، زاویه را عوض کنید تا نتیجه عوض شود. یک لنز را با چند زاویه بسنجید تا تصمیم بهتری بگیرید.",
        children: Table({ head: ["زاویه", "چه چیزی را می‌بیند"], rows: perspectives }),
      }),
      Foot({ page: 8 }),
    ]),

    /* صفحه‌ی ۹: پرسش‌های پرتکرار + جمع‌بندی */
    e(Page, { size: "A4", style: STYLES.page }, [
      e(Head, { label: "عیب‌یابی و جمع‌بندی" }),
      Section({
        title: "پرسش‌های پرتکرار",
        hint: "اگر چیزی کار نکرد، اول این‌جا را ببینید.",
        children: Table({ head: ["پرسش", "پاسخ"], rows: faq }),
      }),
      Section({
        title: "اگر روی گیت‌هاب صفحهٔ سفید دیدید",
        hint: "علت تقریباً همیشه یکی است: فایل منبع سرو می‌شود، نه خروجی build.",
        children: e(View, { style: { borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 14, backgroundColor: "#FFF3F1" } }, [
          e(Bullet, { children: [B("یک: "), T("در ریپو Settings → Pages → Source را روی GitHub Actions بگذارید (فایل workflow اضافه شده).")] }),
          e(Bullet, { children: [B("دو: "), T("یا npm run build را محلی اجرا کنید و فقط محتوای پوشهٔ dist را منتشر کنید.")] }),
          e(Bullet, { children: [B("سه: "), T("اگر پیام «در حال بارگذاری…» را می‌بینید به‌جای صفحهٔ سفید، یعنی همان فایل اشتباه سرو می‌شود.")] }),
        ]),
      }),
      Section({
        title: "اگر همین حالا فقط ده دقیقه وقت دارید",
        children: e(View, { style: { borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 14, backgroundColor: C.violetSoft } }, [
          e(Text, { style: { fontSize: 9, fontWeight: 700, color: C.violetDark, marginBottom: 5 } }, "سه کار کوچک، همین امروز"),
          e(Bullet, { children: [B("۱. "), T("بخش «پروفایل بازی» را باز کنید و دکمه‌ی «بارگذاری نمونه» را بزنید تا ببینید یک پروفایل کامل چه شکلی است.")] }),
          e(Bullet, { children: [B("۲. "), T("به «کارگاه تحلیل» بروید، یک زاویه انتخاب کنید و «تحلیل با موتور داخلی» را بزنید؛ نتیجه بدون هیچ کلیدی و بدون اینترنت آماده می‌شود.")] }),
          e(Bullet, { children: [B("۳. "), T("از «گزارش» خروجی Markdown بگیرید و آن را برای هم‌تیمی‌تان بفرستید. از همین‌جا تصمیم‌های واقعی شروع می‌شود.")] }),
        ]),
      }),
      Foot({ page: 9 }),
    ]),
  ],
);

/* --------------------------------------------------------------- اجرا */
renderToBuffer(doc)
  .then((buf) => {
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, buf);
    console.log(`OK  ${path.relative(ROOT, OUT)}  (${(buf.length / 1024).toFixed(0)} KB)`);
  })
  .catch((err) => {
    console.error("FAILED:", err && err.message ? err.message : err);
    process.exit(1);
  });
