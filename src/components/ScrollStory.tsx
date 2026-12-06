"use client";

import { useRef, useState } from "react";
import { motion, useScroll, useTransform, useSpring, AnimatePresence, useMotionValueEvent } from "motion/react";
import { CampusMap } from "./CampusMap";
import { Stamp } from "./ui";
import { getLocation, walkMinutes } from "@/lib/campus";

/** 示例路线的真实步行时长（由 Location 坐标计算） */
const WALK_MIN = (() => {
  const a = getLocation(46);
  const b = getLocation(3);
  return a && b ? walkMinutes(a, b) : 0;
})();

/* ============================================================
   03 / 滚动叙事 —— 一件委托的一生
   ============================================================ */

const STEPS = [
  {
    n: "01",
    title: "发布委托",
    en: "Post a commission",
    desc: "选好取物点与送达点，写清物品、时间，设定一份报酬。报酬立刻从可用余额转入冻结余额。",
    mapMode: "points" as const,
    accent: "var(--color-brick)",
  },
  {
    n: "02",
    title: "有人接力",
    en: "Someone picks it up",
    desc: "路过的人看到地图上的彩色气泡，按报酬排序后接下这一单。取物点、送达点与路线同时写进他的清单。",
    mapMode: "route" as const,
    accent: "var(--color-mustard)",
  },
  {
    n: "03",
    title: "完成交付",
    en: "Delivered",
    desc: "送达后拍下凭证，双方确认。冻结的报酬转入代理者余额，任务盖上完成印章。",
    mapMode: "done" as const,
    accent: "var(--color-teal-soft)",
  },
];

export function ScrollStory() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 26, mass: 0.4 });

  const [active, setActive] = useState(0);

  // 订阅在 effect 中建立，避免每次渲染重复订阅
  useMotionValueEvent(smooth, "change", (v) => {
    const idx = Math.min(2, Math.floor(v * 3.02));
    setActive((prev) => (idx === prev ? prev : idx));
  });

  const lineScale = useTransform(smooth, [0.12, 0.58], [0, 1]);

  return (
    // 注意：section 不能加 overflow-hidden —— 它会让祖先成为滚动容器，
    // 导致内部 position:sticky 失效，滚动时内容会被占位高度顶走。
    <section ref={ref} className="relative bg-ink text-paper">
      <div className="tint-ink pointer-events-none absolute inset-0" />
      <div className="mx-auto max-w-[1600px] px-5 pb-10 pt-24 sm:px-8 lg:pt-32">
        <div className="flex items-baseline gap-4">
          <span className="font-mono-ui text-[11px] tracking-[0.3em] text-paper/45">03</span>
          <span className="h-px w-10 bg-paper/25" />
          <span className="font-display text-[15px]">一件委托的一生</span>
          <span className="font-mono-ui text-[10px] uppercase tracking-[0.22em] text-paper/40">
            The life of a commission
          </span>
        </div>
      </div>

      <div className="sticky top-0 z-10 h-[100svh] overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.13]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(240,238,230,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(240,238,230,0.4) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />

        <div className="relative mx-auto grid h-full max-w-[1600px] grid-cols-1 items-center gap-8 px-5 sm:px-8 lg:grid-cols-2">
          <div className="relative z-10 order-2 lg:order-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 28, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -22, filter: "blur(8px)" }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="font-display text-[clamp(4rem,10vw,7.5rem)] leading-[0.85] text-paper/12">
                  {STEPS[active].n}
                </div>
                <h3 className="mt-4 font-display text-[clamp(2rem,4.4vw,3.4rem)] leading-tight tracking-tight">
                  {STEPS[active].title}
                </h3>
                <div className="mt-2 font-mono-ui text-[11px] uppercase tracking-[0.24em]" style={{ color: STEPS[active].accent }}>
                  {STEPS[active].en}
                </div>
                <p className="mt-7 max-w-[26rem] text-[15px] leading-[2] text-paper/70 text-pretty">
                  {STEPS[active].desc}
                </p>

                <div className="mt-10 flex items-center gap-3">
                  {STEPS.map((s, i) => (
                    <button
                      key={s.n}
                      onClick={() => {
                        const el = ref.current;
                        if (!el) return;
                        const total = el.offsetHeight - window.innerHeight;
                        window.scrollTo({
                          top: el.offsetTop + (total * (i + 0.5)) / 3,
                          behavior: "smooth",
                        });
                      }}
                      className="group flex items-center gap-2.5"
                    >
                      <span
                        className={`h-[2px] transition-all duration-700 ${
                          i === active ? "w-14" : "w-7 bg-paper/25 group-hover:bg-paper/50"
                        }`}
                        style={i === active ? { background: STEPS[i].accent } : undefined}
                      />
                      <span
                        className={`font-mono-ui text-[10px] tracking-[0.2em] transition-colors ${
                          i === active ? "text-paper" : "text-paper/40"
                        }`}
                      >
                        {s.n}
                      </span>
                    </button>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="relative order-1 h-[40vh] min-h-[300px] lg:order-2 lg:h-[78vh]">
            <div className="absolute inset-0 overflow-hidden border border-paper/15 bg-paper">
              <CampusMap
                pickupId={46}
                deliveryId={3}
                showRoute={STEPS[active].mapMode !== "points"}
                showBubbles={STEPS[active].mapMode === "route"}
              />

              <AnimatePresence>
                {STEPS[active].mapMode === "points" && (
                  <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    transition={{ duration: 0.5 }}
                    className="absolute left-4 top-4 max-w-[190px] bg-ink/92 p-3.5 backdrop-blur-sm"
                  >
                    <div className="font-mono-ui text-[9px] uppercase tracking-[0.2em] text-paper/45">
                      Parcel list
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {[
                        { n: "线性代数教材", c: "书籍", t: ["较重"] },
                        { n: "复习资料", c: "学习资料", t: [] },
                      ].map((it, i) => (
                        <motion.div
                          key={it.n}
                          initial={{ opacity: 0, x: -14 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.15 + i * 0.12 }}
                          className="border-l-2 border-brick pl-2.5"
                        >
                          <div className="font-sans text-[12px] text-paper">{it.n}</div>
                          <div className="font-mono-ui text-[9px] text-paper/45">
                            {it.c}
                            {it.t.length ? ` · ${it.t.join(" / ")}` : ""}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {STEPS[active].mapMode === "route" && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.5 }}
                    className="absolute bottom-4 left-4 flex items-center gap-3 bg-ink/92 px-4 py-3 backdrop-blur-sm"
                  >
                    <div className="relative h-9 w-9 shrink-0">
                      <span className="absolute inset-0 rounded-full bg-brick/25" />
                      <span className="absolute inset-2 rounded-full bg-brick" />
                    </div>
                    <div>
                      <div className="font-sans text-[12px] text-paper">代理者已接单</div>
                      <div className="font-mono-ui text-[9px] text-paper/50">
                        步行约 {WALK_MIN} 分钟 · {getLocation(46)?.name} → {getLocation(3)?.name}
                      </div>
                    </div>
                  </motion.div>
                )}

                {STEPS[active].mapMode === "done" && (
                  <motion.div
                    initial={{ opacity: 0, scale: 1.35, rotate: -14 }}
                    animate={{ opacity: 1, scale: 1, rotate: -9 }}
                    exit={{ opacity: 0, scale: 1.35 }}
                    transition={{ duration: 0.7, type: "spring", stiffness: 180, damping: 13 }}
                    className="absolute right-6 top-8"
                  >
                    <Stamp text="DELIVERED" color="var(--color-brick)" className="text-[15px] px-5 py-3" rot={-9} />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="absolute bottom-0 left-0 h-[3px] w-full bg-paper/15">
                <motion.div className="h-full origin-left bg-mustard" style={{ scaleX: lineScale }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="h-[260svh]" />
    </section>
  );
}
