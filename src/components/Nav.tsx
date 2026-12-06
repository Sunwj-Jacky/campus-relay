"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "motion/react";

/* ============================================================
   横向滚动信息带（Mobbin 风格）
   ============================================================ */

interface MarqueeProps {
  items: ReactNode[];
  reverse?: boolean;
  duration?: number;
  className?: string;
  separator?: ReactNode;
}

export function Marquee({
  items,
  reverse = false,
  duration = 34,
  className = "",
  separator = "◆",
}: MarqueeProps) {
  return (
    <div className={`group relative flex overflow-hidden ${className}`}>
      <div
        className={`flex shrink-0 items-center ${reverse ? "animate-marquee-right" : "animate-marquee-left"}`}
        style={{ ["--marquee-duration" as string]: `${duration}s` }}
      >
        {[0, 1].map((dup) => (
          <div key={dup} className="flex shrink-0 items-center" aria-hidden={dup === 1}>
            {items.map((it, i) => (
              <span key={i} className="flex shrink-0 items-center">
                <span className="px-6">{it}</span>
                <span className="text-ink/25">{separator}</span>
              </span>
            ))}
          </div>
        ))}
      </div>
      <style jsx>{`
        .group:hover > div {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
}

/* ============================================================
   顶部导航 —— 杂志式
   ============================================================ */

const NAV = [
  { label: "委托大厅", en: "Hall", href: "/hall" },
  { label: "发布委托", en: "Post", href: "/publish" },
  { label: "我的接力", en: "My Relay", href: "/my-relay" },
  { label: "校园地图", en: "Map", href: "/hall#map" },
  { label: "我的账户", en: "Account", href: "/account" },
  { label: "管理台", en: "Admin", href: "/admin" },
];

export function Nav({
  variant = "light",
  onLogin,
  onRegister,
}: {
  variant?: "light" | "dark";
  onLogin?: () => void;
  onRegister?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const dark = variant === "dark";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${
        dark ? "bg-ink text-paper" : "bg-paper/85 text-ink backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-8 px-5 sm:px-8">
        <Link href="/" className="group flex items-center gap-2.5">
          <svg width="30" height="30" viewBox="0 0 30 30" className="shrink-0">
            <circle cx="15" cy="15" r="13" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.45" />
            <circle cx="15" cy="15" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.7" />
            <path d="M15 2 v26 M2 15 h26" stroke="currentColor" strokeWidth="0.7" opacity="0.35" />
            <circle cx="15" cy="15" r="2.4" fill="var(--color-brick)" />
          </svg>
          <span className="flex flex-col leading-none">
            <span className="font-display text-[17px] tracking-tight">校园接力</span>
            <span className="font-mono-ui text-[8.5px] uppercase tracking-[0.28em] opacity-55">Campus Relay</span>
          </span>
        </Link>

        <nav className="ml-auto hidden items-center gap-8 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="group relative flex flex-col leading-none">
              <span className="font-sans text-[13.5px] transition-colors group-hover:text-brick">{n.label}</span>
              <span className="mt-[3px] font-mono-ui text-[8px] uppercase tracking-[0.2em] opacity-45">{n.en}</span>
              <span className="absolute -bottom-1 left-0 h-px w-0 bg-brick transition-all duration-500 group-hover:w-full" />
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3 lg:ml-0">
          {onLogin ? (
            <button
              onClick={onLogin}
              className={`hidden rounded-xs border px-4 py-2 font-sans text-[13px] transition-colors duration-300 sm:inline-flex ${
                dark
                  ? "border-paper/30 hover:border-paper hover:bg-paper hover:text-ink"
                  : "border-ink/30 hover:border-ink hover:bg-ink hover:text-paper"
              }`}
            >
              登录
            </button>
          ) : (
            <Link
              href="/login"
              className={`hidden rounded-xs border px-4 py-2 font-sans text-[13px] transition-colors duration-300 sm:inline-flex ${
                dark
                  ? "border-paper/30 hover:border-paper hover:bg-paper hover:text-ink"
                  : "border-ink/30 hover:border-ink hover:bg-ink hover:text-paper"
              }`}
            >
              登录
            </Link>
          )}
          {onRegister ? (
            <button
              onClick={onRegister}
              className={`inline-flex items-center gap-2 rounded-xs px-4 py-2 font-sans text-[13px] transition-colors duration-300 ${
                dark ? "bg-paper text-ink hover:bg-mustard" : "bg-ink text-paper hover:bg-forest-deep"
              }`}
            >
              注册
              <span className="font-mono-ui text-[10px] opacity-60">→</span>
            </button>
          ) : (
            <Link
              href="/register"
              className={`inline-flex items-center gap-2 rounded-xs px-4 py-2 font-sans text-[13px] transition-colors duration-300 ${
                dark ? "bg-paper text-ink hover:bg-mustard" : "bg-ink text-paper hover:bg-forest-deep"
              }`}
            >
              注册
              <span className="font-mono-ui text-[10px] opacity-60">→</span>
            </Link>
          )}

          <button
            onClick={() => setOpen(!open)}
            className="ml-1 flex h-9 w-9 flex-col items-center justify-center gap-[5px] lg:hidden"
            aria-label="菜单"
          >
            <span className={`block h-[1.5px] w-5 bg-current transition-transform duration-300 ${open ? "translate-y-[6.5px] rotate-45" : ""}`} />
            <span className={`block h-[1.5px] w-5 bg-current transition-opacity duration-200 ${open ? "opacity-0" : ""}`} />
            <span className={`block h-[1.5px] w-5 bg-current transition-transform duration-300 ${open ? "-translate-y-[6.5px] -rotate-45" : ""}`} />
          </button>
        </div>
      </div>

      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          className={`overflow-hidden border-t lg:hidden ${dark ? "border-paper/15 bg-ink" : "border-line bg-paper"}`}
        >
          <nav className="flex flex-col px-6 py-3">
            {NAV.map((n) => (
              <Link key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="flex items-baseline justify-between border-b border-current/10 py-4 last:border-0"
              >
                <span className="font-display text-lg">{n.label}</span>
                <span className="font-mono-ui text-[9px] uppercase tracking-[0.2em] opacity-45">{n.en}</span>
              </Link>
            ))}
          </nav>
        </motion.div>
      )}
    </header>
  );
}
