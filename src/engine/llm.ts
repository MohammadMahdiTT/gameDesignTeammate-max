import type { LLMConfig } from "@/types";

/**
 * لایهٔ اتصال مدل زبانی — کاملاً سمت مرورگر، بدون هیچ بک‌اندی.
 * کلید فقط در localStorage مرورگر خودتان می‌ماند.
 *
 * پشتیبانی: هر سرویسِ سازگار با OpenAI (OpenRouter، Groq، Together، LM Studio، Ollama، ...)
 * و Google Gemini.
 */

export const PROVIDER_PRESETS: {
  id: LLMConfig["provider"];
  label: string;
  baseUrl: string;
  models: string[];
  hint: string;
}[] = [
  {
    id: "openai-compatible",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    models: ["openai/gpt-4o-mini", "anthropic/claude-3.5-sonnet", "google/gemini-2.0-flash-001", "meta-llama/llama-3.3-70b-instruct"],
    hint: "کلید را از openrouter.ai/keys بگیرید؛ یک کلید برای ده‌ها مدل.",
  },
  {
    id: "openai-compatible",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    models: ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini"],
    hint: "platform.openai.com/api-keys",
  },
  {
    id: "gemini",
    label: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    models: ["gemini-2.0-flash", "gemini-1.5-flash", "gemini-1.5-pro"],
    hint: "aistudio.google.com/apikey — رایگان و سخاوتمند.",
  },
  {
    id: "openai-compatible",
    label: "Groq (سریع و ارزان)",
    baseUrl: "https://api.groq.com/openai/v1",
    models: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"],
    hint: "console.groq.com/keys",
  },
  {
    id: "openai-compatible",
    label: "Ollama (روی لپ‌تاپ خودتان)",
    baseUrl: "http://localhost:11434/v1",
    models: ["llama3.2", "qwen2.5", "mistral"],
    hint: "کلید لازم نیست؛ Ollama را اجرا کنید. (فقط روی همان دستگاه)",
  },
];

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export class LlmError extends Error {}

/** فراخوانی مدل؛ متن خام را برمی‌گرداند. */
export async function callLLM(
  cfg: LLMConfig,
  messages: ChatMessage[],
  opts: { json?: boolean; maxTokens?: number } = {},
): Promise<string> {
  if (!cfg.apiKey && !cfg.baseUrl.includes("localhost")) {
    throw new LlmError("کلید API تنظیم نشده است. به بخش «تنظیمات» بروید.");
  }
  const temperature = Math.max(0, Math.min(1, cfg.temperature));
  const maxTokens = opts.maxTokens ?? 2600;

  if (cfg.provider === "gemini") {
    const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    const contents = messages
      .filter((m) => m.role !== "system")
      .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
    const url = `${cfg.baseUrl}/models/${cfg.model}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents,
        systemInstruction: system ? { parts: [{ text: system }] } : undefined,
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens,
          ...(opts.json ? { responseMimeType: "application/json" } : {}),
        },
      }),
    });
    if (!res.ok) throw new LlmError(await friendlyError(res));
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
    if (!text) throw new LlmError("پاسخ خالی بود؛ مدل یا کلید را عوض کنید.");
    return text;
  }

  const url = `${cfg.baseUrl.replace(/\/$/, "")}/chat/completions`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      messages,
      temperature,
      max_tokens: maxTokens,
      ...(opts.json ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!res.ok) throw new LlmError(await friendlyError(res));
  const data = await res.json();
  const text: string = data?.choices?.[0]?.message?.content ?? "";
  if (!text) throw new LlmError("پاسخ خالی بود؛ مدل یا کلید را عوض کنید.");
  return text;
}

async function friendlyError(res: Response): Promise<string> {
  let detail = "";
  try {
    const j = await res.json();
    detail = j?.error?.message ?? j?.message ?? "";
  } catch {
    /* ignore */
  }
  if (res.status === 401 || res.status === 403) return `کلید API نامعتبر است (${res.status}). ${detail}`;
  if (res.status === 429) return "محدودیت تعداد درخواست (۴۲۹). چند لحظه بعد دوباره تلاش کنید.";
  return `خطای سرویس (${res.status}). ${detail}`;
}

/** استخراج JSON از متن مدل (مدل‌ها گاهی متن اضافه می‌گذارند) */
export function parseLooseJson<T>(text: string): T | null {
  const cleaned = text
    .replace(/^\s*```(?:json)?/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    /* ادامه بده */
  }
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    } catch {
      /* ادامه بده */
    }
  }
  return null;
}
