import type { Lens } from "@/types";
import { LENSES_1_25 } from "./p1";
import { LENSES_26_50 } from "./p2";
import { LENSES_51_75 } from "./p3";
import { LENSES_76_100 } from "./p4";

/**
 * ۱۰۰ لنز کتاب The Art of Game Design (Jesse Schell)
 * برای افزودن لنز جدید: یک آبجکت Lens به یکی از فایل‌های p*.ts اضافه کنید
 * یا در خود برنامه از بخش «تنظیمات ← لنز سفارشی» استفاده کنید.
 */
export const BASE_LENSES: Lens[] = [
  ...LENSES_1_25,
  ...LENSES_26_50,
  ...LENSES_51_75,
  ...LENSES_76_100,
].sort((a, b) => a.n - b.n);

export * from "./p1";
export * from "./p2";
export * from "./p3";
export * from "./p4";
