"use client";

import { motion, useScroll, useSpring, useMotionValue } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

/* ============================================================
   弹簧文字：鼠标悬停时弹跳并染色（Coolors 式交互）
   ============================================================ */

export function SpringWord({
  children,
  color = "var(--color-brick)",
  className = "",
}: {
  children: ReactNode;
  color?: string;
  className?: string;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 420, damping: 14, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 420, damping: 14, mass: 0.5 });
  const [hover, setHover] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      x.set((e.clientX - cx) * 0.16);
      y.set((e.clientY - cy) * 0.3);
    };
    const onLeave = () => {
      x.set(0);
      y.set(0);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [x, y]);

  return (
    <motion.span
      ref={ref}
      className={`inline-block will-change-transform ${className}`}
      style={{ x: sx, y: sy }}
      onHoverStart={() => setHover(true)}
      onHoverEnd={() => setHover(false)}
      animate={{ scale: hover ? 1.05 : 1, rotate: hover ? -1.5 : 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 12 }}
    >
      <span
        className="inline-block transition-colors duration-[350ms] ease-[cubic-bezier(.22,1,.36,1)]"
        style={{ color: hover ? color : undefined }}
      >
        {children}
      </span>
    </motion.span>
  );
}

/* ============================================================
   侧边滚动进度指示器
   ============================================================ */

export function ScrollRail() {
  const { scrollYProgress } = useScroll();
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.3 });
  const [active, setActive] = useState(0);

  const sections = [
    { key: "Hero", color: "var(--color-brick)" },
    { key: "Mobile", color: "var(--color-mustard-deep)" },
    { key: "Story", color: "var(--color-teal)" },
    { key: "Discover", color: "var(--color-sky)" },
    { key: "Roles", color: "var(--color-lilac)" },
    { key: "Start", color: "var(--color-forest)" },
  ];
  const sectionCount = sections.length;

  useEffect(() => {
    const onScroll = () => {
      const vh = window.innerHeight;
      setActive(Math.min(sectionCount - 1, Math.floor(window.scrollY / (vh * 0.9))));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [sectionCount]);

  return (
    <div className="pointer-events-none fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-3 lg:flex">
      {sections.map((s, i) => (
        <div key={s.key} className="flex items-center gap-2.5">
          <span
            className={`font-mono-ui text-[8.5px] uppercase tracking-[0.16em] transition-all duration-500 ${
              i === active ? "opacity-100" : "text-ink-3 opacity-0"
            }`}
            style={i === active ? { color: s.color } : undefined}
          >
            {s.key}
          </span>
          <span
            className={`h-1.5 w-1.5 rounded-full transition-all duration-500 ${
              i === active ? "scale-125" : "bg-ink/20"
            }`}
            style={i === active ? { background: s.color } : undefined}
          />
        </div>
      ))}
      <div className="mt-2 h-24 w-px bg-ink/12">
        <motion.div className="h-full w-full origin-top" style={{ scaleY, background: sections[active]?.color }} />
      </div>
    </div>
  );
}

/* ============================================================
   配色板：可复制 hex（Coolors 式）
   ============================================================ */

const PALETTE = [
  { hex: "#F0EEE6", name: "纸张白", role: "Paper" },
  { hex: "#202C2A", name: "墨绿黑", role: "Ink" },
  { hex: "#486355", name: "森林绿", role: "Forest" },
  { hex: "#C86F58", name: "砖红", role: "Brick" },
  { hex: "#D3A85F", name: "芥末金", role: "Mustard" },
  { hex: "#8984A4", name: "灰紫", role: "Lilac" },
];

export function Palette() {
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
    } catch {
      /* clipboard 不可用时静默 */
    }
    setCopied(hex);
    setTimeout(() => setCopied(null), 1400);
  };

  return (
    <div className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3 lg:grid-cols-6">
      {PALETTE.map((c) => (
        <button
          key={c.hex}
          onClick={() => copy(c.hex)}
          className="group relative flex h-[104px] flex-col justify-end p-3 text-left transition-transform duration-300 hover:z-10 hover:scale-[1.03]"
          style={{ background: c.hex }}
        >
          <span
            className={`font-mono-ui text-[10px] tracking-wide ${
              c.hex === "#202C2A" ? "text-paper" : "text-ink"
            }`}
          >
            {c.hex}
          </span>
          <span
            className={`mt-0.5 font-sans text-[11.5px] ${
              c.hex === "#202C2A" ? "text-paper/75" : "text-ink/70"
            }`}
          >
            {c.name}
          </span>
          <span
            className={`absolute right-2.5 top-2.5 font-mono-ui text-[8.5px] uppercase tracking-[0.14em] opacity-0 transition-opacity duration-300 group-hover:opacity-70 ${
              c.hex === "#202C2A" ? "text-paper" : "text-ink"
            }`}
          >
            {c.role}
          </span>
          <span
            className={`pointer-events-none absolute inset-0 flex items-center justify-center font-mono-ui text-[11px] font-semibold uppercase tracking-[0.18em] backdrop-blur-[2px] transition-opacity duration-200 ${
              copied === c.hex ? "opacity-100" : "opacity-0"
            } ${c.hex === "#202C2A" ? "bg-ink/60 text-paper" : "bg-paper/70 text-ink"}`}
          >
            已复制
          </span>
        </button>
      ))}
    </div>
  );
}
