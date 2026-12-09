"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from "motion/react";
import { PhoneFrame, Tag } from "./ui";
import { CampusMap } from "./CampusMap";
import { OPEN_TASKS, getLocation } from "@/lib/campus";
import { SpringWord } from "./Interactions";

/* ============================================================
   手机橱窗 —— 滚动时切换内容
   ============================================================ */

/** 报酬最高的三张待接委托（真实 Task 数据） */
const TOP_OPEN = [...OPEN_TASKS].sort((a, b) => b.reward - a.reward).slice(0, 3);

const PHONE_STEPS = [
  { key: "browse", label: "浏览地图", en: "Browse", accent: "var(--color-brick)" },
  { key: "detail", label: "物品详情", en: "Detail", accent: "var(--color-mustard-deep)" },
  { key: "accepted", label: "接单成功", en: "Accepted", accent: "var(--color-forest)" },
  { key: "proof", label: "上传凭证", en: "Proof", accent: "var(--color-lilac-deep)" },
];

export function PhoneShowcase() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [step, setStep] = useState(0);

  // 订阅必须在 effect 中建立，避免每次渲染重复订阅
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const idx = Math.min(PHONE_STEPS.length - 1, Math.floor(v * PHONE_STEPS.length * 1.02));
    setStep((prev) => (idx === prev ? prev : idx));
  });

  return (
    <section ref={ref} className="relative overflow-hidden bg-paper-2/40 py-24 lg:py-32">
      <div className="tint-warm pointer-events-none absolute inset-0" />
      <div className="paper-grid-fine pointer-events-none absolute inset-0 opacity-60" />

      <div className="relative mx-auto max-w-[1600px] px-5 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-[1fr_auto] lg:gap-24">
          {/* 左：说明 + 步骤 */}
          <div>
            <div className="flex items-baseline gap-4">
              <span className="font-mono-ui text-[11px] tracking-[0.3em] text-ink-3">02</span>
              <span className="h-px w-10 bg-line" />
              <span className="font-display text-[15px]">在手机上看看它怎么用</span>
              <span className="font-mono-ui text-[10px] uppercase tracking-[0.22em] text-ink-3/70">
                In your pocket
              </span>
            </div>

            <h2 className="mt-7 font-display text-[clamp(1.9rem,4vw,3.2rem)] leading-[1.16] tracking-tight text-balance">
              一个屏幕，
              <br />
              <SpringWord color="var(--color-mustard-deep)">走完一整段接力。</SpringWord>
            </h2>

            <p className="mt-6 max-w-[28rem] text-[14.5px] leading-[2] text-ink-2 text-pretty">
              打开地图看到附近的单子，点开看清物品与时间，接下之后路线会自动排进你的清单。
              送达时拍张照，系统记录时间，双方确认，钱就到手。
            </p>

            {/* 步骤列表 */}
            <div className="mt-10 flex flex-col gap-0 border-t border-line">
              {PHONE_STEPS.map((s, i) => (
                <button
                  key={s.key}
                  onClick={() => setStep(i)}
                  className={`group flex items-center gap-4 border-b border-line py-4 text-left transition-colors ${
                    i === step ? "text-ink" : "text-ink-3 hover:text-ink-2"
                  }`}
                >
                  <span
                    className={`font-mono-ui text-[10px] tracking-[0.2em] transition-colors ${
                      i === step ? "" : "text-ink-3/60"
                    }`}
                    style={i === step ? { color: s.accent } : undefined}
                  >
                    0{i + 1}
                  </span>
                  <span className="flex-1 font-sans text-[14px]">{s.label}</span>
                  <span className="font-mono-ui text-[9px] uppercase tracking-[0.18em] opacity-50">
                    {s.en}
                  </span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full transition-all duration-500 ${
                      i === step ? "scale-100" : "scale-50 bg-ink/20"
                    }`}
                    style={i === step ? { background: s.accent } : undefined}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* 右：手机 */}
          <div className="flex justify-center lg:justify-end">
            <PhoneFrame className="w-[280px] sm:w-[300px]">
              <div className="relative h-[570px] overflow-hidden bg-paper">
                <AnimatePresence mode="wait">
                  {step === 0 && <BrowseScreen key="browse" />}
                  {step === 1 && <DetailScreen key="detail" />}
                  {step === 2 && <AcceptedScreen key="accepted" />}
                  {step === 3 && <ProofScreen key="proof" />}
                </AnimatePresence>
              </div>
            </PhoneFrame>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 手机屏 1：浏览地图 ---------- */

function BrowseScreen() {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="flex h-full flex-col"
    >
      <div className="px-4 pb-3 pt-4">
        <div className="flex items-center justify-between">
          <span className="font-display text-[15px]">委托大厅</span>
          <span className="font-mono-ui text-[9px] text-ink-3">中关村校区</span>
        </div>
        <div className="mt-3 flex gap-1.5 overflow-hidden">
          {["全部", "书籍", "快递", "学习资料"].map((f, i) => (
            <span
              key={f}
              className={`shrink-0 rounded-full px-2.5 py-1 font-mono-ui text-[9.5px] ${
                i === 0 ? "bg-ink text-paper" : "border border-line text-ink-3"
              }`}
            >
              {f}
            </span>
          ))}
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden border-y border-line">
        <CampusMap showBubbles panZoom={false} />
        <div className="absolute bottom-2 left-2 bg-ink/88 px-2 py-1 font-mono-ui text-[8.5px] text-paper">
          10 个区域 · 12 单待接
        </div>
      </div>

      <div className="px-4 py-3">
        <div className="font-mono-ui text-[9px] uppercase tracking-[0.2em] text-ink-3">
          按报酬排序
        </div>
        <div className="mt-2 space-y-1.5">
          {TOP_OPEN.map((t, i) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.12 + i * 0.1 }}
              className="flex items-center gap-2.5 border border-line px-2.5 py-2"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate font-sans text-[11px]">
                  {t.items.map((it) => it.name).join("、") || t.title}
                </div>
                <div className="truncate font-mono-ui text-[8.5px] text-ink-3">
                  {getLocation(t.pickupId)?.name} → {getLocation(t.deliveryId)?.name}
                </div>
              </div>
              <span className="font-display text-[15px] text-brick">¥{t.reward}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ---------- 手机屏 2：物品详情 ---------- */

function DetailScreen() {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="flex h-full flex-col"
    >
      <div className="relative h-[190px] shrink-0 overflow-hidden border-b border-line">
        <CampusMap pickupId={46} deliveryId={3} showRoute panZoom={false} />
        <div className="absolute left-3 top-3 bg-paper/92 px-2 py-1 font-mono-ui text-[8.5px] text-ink-3 backdrop-blur-sm">
          {getLocation(46)?.name} → {getLocation(3)?.name}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="font-mono-ui text-[9px] uppercase tracking-[0.2em] text-ink-3">
              CR—002481
            </div>
            <div className="mt-1 font-display text-[19px] leading-tight">帮忙代取两本教材</div>
          </div>
          <div className="text-right">
            <div className="font-mono-ui text-[10px] text-ink-3">报酬</div>
            <div className="font-display text-[24px] leading-none text-brick">¥18</div>
          </div>
        </div>

        <div className="mt-4 space-y-2 border-t border-line pt-3">
          {[
            { n: "线性代数教材", c: "书籍", q: "×2", t: ["较重", "易折损"] },
            { n: "复习资料", c: "学习资料", q: "×1", t: [] },
          ].map((it) => (
            <div key={it.n} className="border border-line p-2.5">
              <div className="flex items-center justify-between">
                <span className="font-sans text-[12px]">{it.n}</span>
                <span className="font-mono-ui text-[10px] text-ink-3">{it.q}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                <Tag tone="default">{it.c}</Tag>
                {it.t.map((x) => (
                  <Tag key={x} tone="brick">{x}</Tag>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 space-y-1.5 font-mono-ui text-[9.5px] text-ink-2">
          <div className="flex gap-2">
            <span className="text-brick">取</span>
            <span>中国人民大学图书馆</span>
          </div>
          <div className="flex gap-2">
            <span className="text-forest">送</span>
            <span>品园3楼 · 楼栋公共区域入口附近</span>
          </div>
          <div className="flex gap-2">
            <span className="text-mustard-deep">时</span>
            <span>今日 12:30 前送达</span>
          </div>
        </div>
      </div>

      <div className="shrink-0 border-t border-line p-3">
        <div className="bg-ink py-3 text-center font-sans text-[13px] text-paper">
          接下这一单（锁定给你）
        </div>
      </div>
    </motion.div>
  );
}

/* ---------- 手机屏 3：接单成功 ---------- */

function AcceptedScreen() {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="flex h-full flex-col"
    >
      <div className="relative h-[220px] shrink-0 overflow-hidden border-b border-line">
        <CampusMap pickupId={46} deliveryId={3} showRoute showBubbles panZoom={false} />
        <div className="absolute left-1/2 top-4 -translate-x-1/2 bg-ink px-3 py-1.5 font-mono-ui text-[9px] uppercase tracking-[0.16em] text-paper">
          已接单
        </div>
      </div>

      <div className="flex-1 px-4 py-4">
        <div className="font-display text-[18px]">接力清单</div>
        <div className="mt-1 font-mono-ui text-[9px] text-ink-3">今天 2 单 · 累计接单报酬 ¥30</div>

        <div className="mt-4 space-y-3">
          {[
            { n: "CR—002481", t: "代取两本教材", r: "18", step: 0 },
            { n: "CR—002486", t: "取实验报告", r: "12", step: 1 },
          ].map((x, i) => (
            <motion.div
              key={x.n}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + i * 0.12 }}
              className="border border-line p-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-ui text-[9px] text-ink-3">{x.n}</span>
                <span className="font-display text-[15px] text-brick">¥{x.r}</span>
              </div>
              <div className="mt-1 font-sans text-[12px]">{x.t}</div>
              {/* 时间轴 */}
              <div className="mt-3 flex items-center gap-1">
                {["已接单", "前往取物", "已取物", "已送达"].map((s, k) => (
                  <div key={s} className="flex flex-1 items-center gap-1">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        k <= x.step ? "bg-brick" : "bg-ink/15"
                      }`}
                    />
                    {k < 3 && (
                      <span className={`h-px flex-1 ${k < x.step ? "bg-brick" : "bg-ink/15"}`} />
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-1.5 flex justify-between font-mono-ui text-[8px] text-ink-3">
                <span>已接单</span>
                <span>前往取物</span>
                <span>已取物</span>
                <span>已送达</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ---------- 手机屏 4：上传凭证 ---------- */

function ProofScreen() {
  const [done, setDone] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="flex h-full flex-col"
    >
      <div className="px-4 pb-3 pt-4">
        <div className="font-mono-ui text-[9px] uppercase tracking-[0.2em] text-ink-3">
          交付凭证 · DELIVERY
        </div>
        <div className="mt-1 font-display text-[18px]">送到 {`品园3楼`}</div>
      </div>

      <div className="mx-4 flex flex-1 flex-col items-center justify-center border border-dashed border-ink/25 bg-paper-2/40">
        <motion.div
          animate={done ? { scale: [1, 1.06, 1] } : {}}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center gap-3"
        >
          <div
            className={`flex h-20 w-20 items-center justify-center rounded-full border-2 transition-colors duration-500 ${
              done ? "border-forest bg-forest/12" : "border-ink/20"
            }`}
          >
            {done ? (
              <motion.svg
                width="34" height="34" viewBox="0 0 34 34"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              >
                <path d="M7 17.5 L14 24 L27 10" fill="none" stroke="var(--color-forest)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </motion.svg>
            ) : (
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="rgba(32,44,42,0.4)" strokeWidth="1.4">
                <path d="M4 8h3l2-3h6l2 3h3v11H4z" strokeLinejoin="round" />
                <circle cx="12" cy="13.5" r="3.2" />
              </svg>
            )}
          </div>
          <div className="font-sans text-[12px] text-ink-2">
            {done ? "凭证已上传" : "拍摄或上传交付照片"}
          </div>
          <div className="font-mono-ui text-[9px] text-ink-3">
            {done ? "DELIVERY.svg · 928 KB" : "支持 JPG / PNG"}
          </div>
        </motion.div>
      </div>

      <div className="p-4">
        <div className="border border-line p-3">
          <div className="font-mono-ui text-[9px] uppercase tracking-[0.18em] text-ink-3">
            确认时间（服务器记录）
          </div>
          <div className="mt-1 font-mono-ui text-[13px] text-ink">2026-12-05 09:41:26</div>
        </div>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setDone(true)}
          className={`mt-3 w-full py-3 font-sans text-[13px] transition-colors ${
            done ? "bg-forest text-paper" : "bg-ink text-paper"
          }`}
        >
          {done ? "已确认交付" : "确认交付"}
        </motion.button>
      </div>
    </motion.div>
  );
}
