"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import { useRef, type ReactNode, type CSSProperties } from "react";

/* ============================================================
   基础构件：票据 / 邮戳 / 按钮 / 磁吸 / 手机模型 / 标签
   ============================================================ */

export function Ticket({
  children,
  className = "",
  perforation = true,
  style,
}: {
  children: ReactNode;
  className?: string;
  perforation?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div className={`ticket relative ${perforation ? "ticket-perf" : ""} ${className}`} style={style}>
      {children}
    </div>
  );
}

export function Stamp({
  text,
  color = "var(--color-brick)",
  className = "",
  rot = -9,
}: {
  text: string;
  color?: string;
  className?: string;
  rot?: number;
}) {
  return (
    <div
      className={`stamp inline-flex items-center justify-center px-3 py-1.5 font-mono-ui text-[12px] font-semibold uppercase ${className}`}
      style={{ color, ["--stamp-rot" as string]: `${rot}deg` }}
    >
      {text}
    </div>
  );
}

export function SectionNum({ n, label, en }: { n: string; label: string; en?: string }) {
  return (
    <div className="flex flex-wrap items-baseline gap-4">
      <span className="font-mono-ui text-[11px] tracking-[0.3em] text-ink-3">{n}</span>
      <span className="h-px w-10 bg-line" />
      <span className="font-display text-[15px] text-ink">{label}</span>
      {en && <span className="font-mono-ui text-[10px] uppercase tracking-[0.22em] text-ink-3/70">{en}</span>}
    </div>
  );
}

export function RelayButton({
  children,
  href,
  variant = "solid",
  className = "",
  onClick,
  type,
}: {
  children: ReactNode;
  href?: string;
  variant?: "solid" | "outline" | "ghost" | "brick";
  className?: string;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  const base =
    "group relative inline-flex min-h-[44px] items-center justify-center gap-2.5 px-5 py-3 font-sans text-[13.5px] sm:px-7 sm:py-3.5 sm:text-[14px] font-medium tracking-wide transition-all duration-500 disabled:opacity-40";

  const styles: Record<string, string> = {
    solid: "bg-ink text-paper hover:bg-forest-deep",
    brick: "bg-brick text-paper hover:bg-brick-deep",
    outline: "border border-ink/35 text-ink hover:border-ink hover:bg-ink hover:text-paper",
    ghost: "text-ink hover:text-brick",
  };

  const inner = (
    <>
      <span className="relative z-10 flex items-center gap-2.5">{children}</span>
      {variant === "solid" || variant === "brick" ? (
        <span className="absolute inset-0 origin-bottom scale-y-0 bg-forest transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-y-100" />
      ) : null}
    </>
  );

  if (href) {
    return (
      <a href={href} className={`${base} ${styles[variant]} ${className}`}>
        {inner}
      </a>
    );
  }
  return (
    <button type={type ?? "button"} onClick={onClick} className={`${base} ${styles[variant]} ${className}`}>
      {inner}
    </button>
  );
}

export function Magnetic({
  children,
  strength = 12,
  className = "",
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 260, damping: 18, mass: 0.4 });
  const y = useSpring(my, { stiffness: 260, damping: 18, mass: 0.4 });

  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ x, y }}
      onMouseMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        mx.set(((e.clientX - r.left) / r.width - 0.5) * strength * 2);
        my.set(((e.clientY - r.top) / r.height - 0.5) * strength * 2);
      }}
      onMouseLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

export function SplitHeading({
  text,
  className = "",
  delay = 0,
  highlight = [],
}: {
  text: string;
  className?: string;
  delay?: number;
  highlight?: number[];
}) {
  const chars = Array.from(text);
  return (
    <span className={className}>
      {chars.map((c, i) => (
        <motion.span
          key={i}
          className="inline-block"
          initial={{ opacity: 0, y: "0.45em", filter: "blur(8px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.85, delay: delay + i * 0.035, ease: [0.22, 1, 0.36, 1] }}
          style={highlight.includes(i) ? { color: "var(--color-brick)" } : undefined}
        >
          {c}
        </motion.span>
      ))}
    </span>
  );
}

export function Reveal({
  children,
  delay = 0,
  y = 26,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function PhoneFrame({
  children,
  className = "",
  glow = true,
}: {
  children: ReactNode;
  className?: string;
  glow?: boolean;
}) {
  return (
    <div className={`relative ${className}`}>
      {glow && (
        <div className="absolute -inset-10 -z-10 rounded-[64px] bg-[radial-gradient(ellipse_at_center,rgba(72,99,85,0.22),transparent_66%)]" />
      )}
      <div className="relative rounded-[38px] border border-ink/25 bg-ink p-[3px] shadow-[0_30px_70px_-30px_rgba(32,44,42,0.65)]">
        <div className="relative overflow-hidden rounded-[35px] bg-paper">
          <div className="flex items-center justify-between bg-ink px-5 pb-1.5 pt-2.5 font-mono-ui text-[10px] text-paper/90">
            <span>9:41</span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-[6px] w-[9px] rounded-[1px] bg-paper/80" />
              <span className="inline-block h-[8px] w-[11px] rounded-[1px] border border-paper/70" />
            </span>
          </div>
          <div className="relative">{children}</div>
          <div className="absolute inset-x-0 bottom-0 flex justify-center pb-2">
            <span className="h-[3px] w-24 rounded-full bg-ink/25" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function Tag({
  children,
  tone = "default",
  className = "",
}: {
  children: ReactNode;
  tone?: "default" | "brick" | "forest" | "mustard" | "lilac";
  className?: string;
}) {
  const tones: Record<string, string> = {
    default: "border-line text-ink-3",
    brick: "border-brick/45 text-brick bg-brick/10",
    forest: "border-forest/45 text-forest bg-forest/10",
    mustard: "border-mustard/55 text-mustard-deep bg-mustard/15",
    lilac: "border-lilac/45 text-lilac-deep bg-lilac/12",
  };
  return (
    <span
      className={`inline-flex items-center rounded-xs border px-2 py-1 font-mono-ui text-[10.5px] tracking-wide ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StatCell({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string | number;
  sub?: string;
  tone?: "brick" | "forest" | "mustard" | "lilac";
}) {
  const color =
    tone === "brick"
      ? "text-brick"
      : tone === "forest"
        ? "text-forest"
        : tone === "mustard"
          ? "text-mustard-deep"
          : tone === "lilac"
            ? "text-lilac-deep"
            : "text-ink";
  return (
    <div className="flex flex-col gap-1">
      <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">{label}</span>
      <span className={`font-display text-2xl leading-none ${color}`}>{value}</span>
      {sub && <span className="font-mono-ui text-[11px] text-ink-3">{sub}</span>}
    </div>
  );
}
