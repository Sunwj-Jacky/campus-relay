"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Reveal } from "./ui";
import { SpringWord } from "./Interactions";

/* ============================================================
   05 / 双角色
   ============================================================ */

export function DualRole() {
  const [tab, setTab] = useState<"publisher" | "relay">("publisher");

  const roles = {
    publisher: {
      n: "A",
      title: "发布人",
      en: "Publisher",
      lead: "你有一件东西需要人拿。",
      points: [
        { t: "写清物品", d: "品类、标签、图片、注意事项，一件一条，不用憋成一段话。" },
        { t: "设定时间", d: "开始时间代表东西已经备好，截止时间是你希望送达的最晚点。" },
        { t: "自己定价", d: "报酬由你定，上限 200 元。没人接之前还能往上加，接单后报酬锁定。" },
      ],
      accent: "var(--color-brick)",
    },
    relay: {
      n: "B",
      title: "接单人",
      en: "Relay",
      lead: "你正好要路过那一段。",
      points: [
        { t: "按报酬挑单", d: "地图上彩色气泡直接告诉你哪一片需求最多，列表按金额排好。" },
        { t: "一单一接单", d: "一单只属于一位接单人，接单即锁定；你可以同时接多单，按取送地点排顺序，一次出门全送完。" },
        { t: "按时就有回报", d: "准时完成加信誉分，好评再多加。被投诉会掉分，可以申诉；管理员也会根据核实情况加分或减分。" },
      ],
      accent: "var(--color-forest)",
    },
  } as const;

  const cur = roles[tab];

  return (
    <section className="relative overflow-hidden bg-ink py-24 text-paper lg:py-32">
      <div className="tint-ink pointer-events-none absolute inset-0" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.1]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(240,238,230,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(240,238,230,0.4) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div className="pointer-events-none absolute -right-[6%] top-[18%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(211,168,95,0.12),transparent_68%)]" />

      <div className="relative mx-auto max-w-[1600px] px-5 sm:px-8">
        <Reveal>
          <div className="flex items-baseline gap-4">
            <span className="font-mono-ui text-[11px] tracking-[0.3em] text-paper/45">05</span>
            <span className="h-px w-10 bg-paper/25" />
            <span className="font-display text-[15px]">同一个账号，两种角色</span>
            <span className="font-mono-ui text-[10px] uppercase tracking-[0.22em] text-paper/40">
              Two roles, one account
            </span>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[0.85fr_1fr] lg:gap-20">
          <div>
            <Reveal delay={0.08}>
              <div className="inline-flex border border-paper/20">
                {(["publisher", "relay"] as const).map((k) => (
                  <button
                    key={k}
                    onClick={() => setTab(k)}
                    className={`relative px-6 py-3 font-sans text-[13px] transition-colors duration-300 ${
                      tab === k ? "text-ink" : "text-paper/55 hover:text-paper"
                    }`}
                  >
                    {tab === k && (
                      <motion.span
                        layoutId="role-tab"
                        className="absolute inset-0"
                        style={{ background: roles[k].accent }}
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    )}
                    <span className="relative z-10">{roles[k].title}</span>
                  </button>
                ))}
              </div>
            </Reveal>

            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="mt-10"
              >
                <div
                  className="font-display text-[clamp(3.5rem,9vw,6.5rem)] leading-[0.86]"
                  style={{ color: cur.accent }}
                >
                  {cur.n}
                </div>
                <h3 className="mt-4 font-display text-[clamp(1.8rem,3.6vw,2.8rem)] leading-tight">
                  {cur.lead}
                </h3>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex flex-col justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="divide-y divide-paper/12 border-t border-paper/12"
              >
                {cur.points.map((p, i) => (
                  <motion.div
                    key={p.t}
                    initial={{ opacity: 0, x: 22 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + i * 0.09, duration: 0.5 }}
                    className="group flex gap-6 py-6"
                  >
                    <span className="font-mono-ui text-[10px] tracking-[0.2em] text-paper/35">
                      0{i + 1}
                    </span>
                    <div>
                      <div className="font-display text-[19px]">
                        <SpringWord color="var(--color-mustard)">{p.t}</SpringWord>
                      </div>
                      <div className="mt-2 max-w-[30rem] text-[14px] leading-[1.9] text-paper/60">
                        {p.d}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   06 / 最终 CTA
   ============================================================ */

export function FinalCTA() {
  return (
    <section className="relative overflow-hidden bg-forest-deep text-paper">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_18%_10%,rgba(211,168,95,0.28),transparent_62%),radial-gradient(65%_58%_at_85%_18%,rgba(200,111,88,0.24),transparent_60%)]" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(240,238,230,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(240,238,230,0.45) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      />

      <div className="relative mx-auto max-w-[1600px] px-5 py-28 sm:px-8 lg:py-40">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1fr_auto]">
          <div>
            <Reveal>
              <div className="font-mono-ui text-[10px] uppercase tracking-[0.32em] text-paper/45">
                06 / Start here
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="mt-6 font-display text-[clamp(2.4rem,6vw,5rem)] leading-[1.05] tracking-tight text-balance">
                下一段路，从这里开始。
              </h2>
            </Reveal>
            <Reveal delay={0.2}>
              <p className="mt-7 max-w-[26rem] text-[14.5px] leading-[2] text-paper/65">
                校园里的每一天都有人在赶路。注册之后，你可以发布一份委托，也可以顺手接下别人的一单。
              </p>
            </Reveal>
            <Reveal delay={0.3}>
              <div className="mt-10 flex flex-wrap gap-3">
                <Link href="/hall"
                  className="group relative inline-flex items-center gap-3 overflow-hidden bg-paper px-7 py-4 font-sans text-[14px] text-ink"
                >
                  <span className="absolute inset-0 origin-bottom scale-y-0 bg-mustard transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-y-100" />
                  <span className="relative z-10">进入校园地图</span>
                  <span className="relative z-10 font-mono-ui text-[11px] opacity-50 transition-transform duration-500 group-hover:translate-x-1">
                    →
                  </span>
                </Link>
                <Link href="/register"
                  className="inline-flex items-center gap-3 border border-paper/30 px-7 py-4 font-sans text-[14px] text-paper transition-colors duration-400 hover:border-paper hover:bg-paper/10"
                >
                  注册一个账号
                </Link>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.35} className="hidden lg:block">
            <svg width="380" height="300" viewBox="0 0 380 300" className="overflow-visible">
              <motion.path
                d="M 30 250 C 90 250, 80 170, 140 165 S 190 90, 250 95 S 300 45, 350 40"
                fill="none"
                stroke="rgba(240,238,230,0.2)"
                strokeWidth="2"
              />
              <motion.path
                d="M 30 250 C 90 250, 80 170, 140 165 S 190 90, 250 95 S 300 45, 350 40"
                fill="none"
                stroke="var(--color-mustard)"
                strokeWidth="2.6"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.circle
                cx="30" cy="250" r="6" fill="var(--color-brick)"
                initial={{ scale: 0 }} whileInView={{ scale: 1 }}
                viewport={{ once: true }} transition={{ delay: 0.1 }}
              />
              <motion.circle
                cx="350" cy="40" r="6" fill="var(--color-paper)"
                initial={{ scale: 0 }} whileInView={{ scale: 1 }}
                viewport={{ once: true }} transition={{ delay: 2 }}
              />
              <text x="30" y="278" fontSize="11" fill="rgba(240,238,230,0.5)" fontFamily="var(--font-mono)" letterSpacing="2">
                PICK UP
              </text>
              <text x="318" y="24" fontSize="11" fill="rgba(240,238,230,0.5)" fontFamily="var(--font-mono)" letterSpacing="2">
                DROP OFF
              </text>
            </svg>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
