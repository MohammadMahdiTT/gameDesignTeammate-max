import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ReactNode } from "react";
import type { Verdict } from "@/types";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

/* ---------------- Buttons ---------------- */
export function Btn({
  children,
  onClick,
  variant = "default",
  className,
  disabled,
  title,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "default" | "primary" | "neon" | "ghost";
  className?: string;
  disabled?: boolean;
  title?: string;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "btn",
        variant === "primary" && "btn-primary",
        variant === "neon" && "btn-neon",
        variant === "ghost" && "btn-ghost",
        className,
      )}
    >
      {children}
    </button>
  );
}

/* ---------------- Panel ---------------- */
export function Panel({
  children,
  className,
  hover,
  holo,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  holo?: boolean;
}) {
  return (
    <div className={cn("panel", hover && "panel-hover", holo && "holo", className)}>{children}</div>
  );
}

export function SectionTitle({
  icon,
  title,
  subtitle,
  right,
}: {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-white">
          {icon}
          {title}
        </h2>
        {subtitle && <p className="mt-1 max-w-2xl text-sm leading-7 text-slate-400">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

/* ---------------- Verdict / Score ---------------- */
export const VERDICT_META: Record<Verdict, { label: string; emoji: string; cls: string }> = {
  power: { label: "قوت", emoji: "💪", cls: "text-emerald-300 border-emerald-400/40 bg-emerald-400/10" },
  risk: { label: "ریسک", emoji: "🔥", cls: "text-rose-300 border-rose-400/40 bg-rose-400/10" },
  watch: { label: "بازبینی", emoji: "👀", cls: "text-amber-300 border-amber-400/40 bg-amber-400/10" },
  unknown: { label: "داده کم", emoji: "❓", cls: "text-slate-300 border-slate-400/40 bg-slate-400/10" },
};

export function VerdictBadge({ v, score }: { v: Verdict; score?: number }) {
  const m = VERDICT_META[v];
  return (
    <span className={cn("mono inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold", m.cls)}>
      <span>{m.emoji}</span>
      {m.label}
      {typeof score === "number" && <span className="opacity-70">· {score}</span>}
    </span>
  );
}

export function ScoreRing({ value, size = 76, label }: { value: number; size?: number; label?: string }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const off = c - (Math.max(0, Math.min(100, value)) / 100) * c;
  const hue = value >= 68 ? "#34d399" : value >= 46 ? "#fbbf24" : "#fb7185";
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={hue}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={off}
          style={{ transition: "stroke-dashoffset .7s cubic-bezier(.2,.9,.3,1), stroke .4s" }}
        />
      </svg>
      <div className="absolute text-center leading-none">
        <div className="mono text-lg font-bold text-white">{value}</div>
        {label && <div className="mt-0.5 text-[9px] text-slate-400">{label}</div>}
      </div>
    </div>
  );
}

export function Bar({ value, className }: { value: number; className?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-white/8", className)}>
      <div
        className="h-full rounded-full bg-gradient-to-l from-neon via-arcade to-plasma"
        style={{ width: `${v}%`, transition: "width .6s cubic-bezier(.2,.9,.3,1)" }}
      />
    </div>
  );
}

/* ---------------- Forms ---------------- */
export function Field({
  label,
  hint,
  children,
  required,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <div className="block">
      <span className="mb-1.5 flex items-center gap-1 text-xs font-bold text-slate-300">
        {label}
        {required && <span className="text-plasma">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] leading-5 text-slate-500">{hint}</span>}
    </div>
  );
}

export function TagInput({
  value,
  onChange,
  placeholder,
  suggestions = [],
}: {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  suggestions?: string[];
}) {
  const add = (t: string) => {
    const v = t.trim();
    if (v && !value.includes(v)) onChange([...value, v]);
  };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-arcade/25 bg-[#06091a]/80 p-2">
        {value.map((t) => (
          <span key={t} className="chip chip-on">
            {t}
            <button
              className="opacity-60 hover:text-plasma"
              onClick={() => onChange(value.filter((x) => x !== t))}
              aria-label="حذف"
            >
              ✕
            </button>
          </span>
        ))}
        <input
          className="min-w-24 flex-1 bg-transparent px-1 text-sm text-slate-100 outline-none placeholder:text-slate-600"
          placeholder={placeholder}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(e.currentTarget.value);
              e.currentTarget.value = "";
            }
          }}
          onBlur={(e) => {
            if (e.currentTarget.value) {
              add(e.currentTarget.value);
              e.currentTarget.value = "";
            }
          }}
        />
      </div>
      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {suggestions
            .filter((s) => !value.includes(s))
            .slice(0, 14)
            .map((s) => (
              <button key={s} className="chip" onClick={() => add(s)}>
                + {s}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

export function Stat({
  icon,
  value,
  label,
  className,
}: {
  icon: string;
  value: ReactNode;
  label: string;
  className?: string;
}) {
  return (
    <Panel className={cn("p-4", className)} hover>
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/6 text-lg">{icon}</span>
        <div>
          <div className="mono text-xl font-bold text-white">{value}</div>
          <div className="text-[11px] text-slate-400">{label}</div>
        </div>
      </div>
    </Panel>
  );
}

/* ---------------- Markdown ساده ---------------- */
export function Markdown({ text }: { text: string }) {
  const lines = (text || "").split("\n");
  return (
    <div className="md">
      {lines.map((line, i) => {
        const t = line.trim();
        if (!t) return <div key={i} className="h-2" />;
        if (t.startsWith("### ")) return <h3 key={i}>{t.slice(4)}</h3>;
        if (t.startsWith("## ")) return <h2 key={i}>{t.slice(3)}</h2>;
        if (t.startsWith("# ")) return <h2 key={i}>{t.slice(2)}</h2>;
        if (t.startsWith("> ")) return <blockquote key={i}>{inline(t.slice(2))}</blockquote>;
        if (/^[-*•]\s/.test(t)) return <li key={i}>{inline(t.replace(/^[-*•]\s/, ""))}</li>;
        if (/^\d+[.)]\s/.test(t)) return <li key={i}>{inline(t.replace(/^\d+[.)]\s/, ""))}</li>;
        return <p key={i}>{inline(t)}</p>;
      })}
    </div>
  );
}

function inline(s: string): ReactNode {
  const parts = s.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("`") && p.endsWith("`")) return <code key={i}>{p.slice(1, -1)}</code>;
    return <span key={i}>{p}</span>;
  });
}

export function Empty({ icon, text, children }: { icon: string; text: string; children?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-white/12 bg-white/2 p-10 text-center">
      <div className="floaty text-4xl">{icon}</div>
      <p className="mt-3 max-w-md text-sm leading-7 text-slate-400">{text}</p>
      {children}
    </div>
  );
}
