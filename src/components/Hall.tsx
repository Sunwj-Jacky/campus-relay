"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CampusMap } from "@/components/CampusMap";
import { Tag, Stamp } from "@/components/ui";
import { Nav } from "@/components/Nav";
import { TASKS, getLocation, ZONES, type RelayTask } from "@/lib/campus";
import { zoneColor } from "@/lib/map-colors";

/* ============================================================
   委托大厅 —— 地图 + 票据双栏工作台
   ============================================================ */

const FILTERS = ["全部", "书籍", "快递", "学习资料", "文具", "日用品"];

export function Hall() {
  const [cat, setCat] = useState("全部");
  const [zone, setZone] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [minReward, setMinReward] = useState(0);

  const filtered = useMemo(() => {
    return TASKS.filter((t) => {
      if (t.status === "COMPLETED") return false;
      if (zone && t.zone !== zone) return false;
      if (minReward > 0 && t.reward < minReward) return false;
      if (cat !== "全部" && !t.items.some((i) => i.category === cat)) return false;
      return true;
    }).sort((a, b) => b.reward - a.reward);
  }, [cat, zone, minReward]);

  const activeZone = hover ?? zone;

  return (
    <main className="min-h-svh bg-paper pt-16">
      <Nav />
      <div className="mx-auto max-w-[1700px] px-4 py-6 sm:px-6">
        {/* 顶部工具条 */}
        <div className="flex flex-wrap items-center gap-3 border-b border-line pb-5">
          <div>
            <h1 className="font-display text-[26px] leading-none">委托大厅</h1>
            <div className="mt-1.5 font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
              中关村校区 · {filtered.length} 单待接
            </div>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {/* 品类 */}
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  onClick={() => setCat(f)}
                  className={`rounded-full border px-3 py-1.5 font-sans text-[12px] transition-all duration-300 ${
                    cat === f
                      ? "border-ink bg-ink text-paper"
                      : "border-line text-ink-3 hover:border-ink/50 hover:text-ink"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {/* 报酬筛选 */}
            <div className="flex items-center gap-2 border-l border-line pl-3">
              <span className="font-mono-ui text-[10px] uppercase tracking-[0.16em] text-ink-3">
                报酬 ≥
              </span>
              {[0, 8, 12, 16].map((v) => (
                <button
                  key={v}
                  onClick={() => setMinReward(v)}
                  className={`font-mono-ui text-[12px] transition-colors ${
                    minReward === v ? "text-brick" : "text-ink-3 hover:text-ink"
                  }`}
                >
                  {v === 0 ? "0" : `¥${v}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 主体 */}
        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.5fr_1fr]">
          {/* 地图 */}
          <div className="relative h-[440px] overflow-hidden border border-ink/15 bg-paper lg:h-[calc(100svh-11rem)] lg:sticky lg:top-20">
            <CampusMap
              showBubbles
              interactive
              onBubbleClick={(z) => setZone(zone === z ? null : z)}
              highlightZone={hover ?? zone}
            />
            <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-1.5">
              <div className="bg-ink/90 px-3 py-1.5 font-mono-ui text-[9.5px] uppercase tracking-[0.2em] text-paper">
                Campus / 待接委托
              </div>
              <div className="bg-paper/90 px-3 py-1 font-mono-ui text-[9px] text-ink-3 backdrop-blur-sm">
                彩色气泡 = 该区域单量
              </div>
            </div>
            {zone && (
              <motion.button
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => setZone(null)}
                className="absolute right-4 top-4 bg-brick px-3 py-1.5 font-mono-ui text-[9.5px] uppercase tracking-[0.16em] text-paper"
              >
                {ZONES.find((z) => z.key === zone)?.name} ×
              </motion.button>
            )}
            <div className="pointer-events-none absolute bottom-4 right-4">
              <Stamp text="LIVE" color="var(--color-brick)" rot={8} />
            </div>
          </div>

          {/* 票据列表 */}
          <div className="flex flex-col border border-ink/15 bg-paper xl:h-[calc(100svh-11rem)]">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <span className="font-display text-[15px]">按报酬排序</span>
              <span className="font-mono-ui text-[9.5px] uppercase tracking-[0.18em] text-ink-3">
                {filtered.length} results
              </span>
            </div>

            <div className="flex-1 divide-y divide-line overflow-y-auto">
              <AnimatePresence mode="popLayout">
                {filtered.slice(0, 60).map((t, i) => (
                  <TaskTicket
                    key={t.id}
                    task={t}
                    index={i}
                    onHover={setHover}
                  />
                ))}
              </AnimatePresence>

              {filtered.length > 60 && (
                <div className="px-5 py-4 text-center font-mono-ui text-[10px] uppercase tracking-[0.18em] text-ink-3">
                  显示前 60 单 · 共 {filtered.length} 单符合条件
                </div>
              )}

              {filtered.length === 0 && (
                <div className="flex flex-col items-center gap-3 px-6 py-20 text-center">
                  <div className="font-display text-[19px] text-ink-3">这一片暂时没有单子</div>
                  <p className="max-w-[24rem] text-[12.5px] leading-[1.9] text-ink-3">
                    换个区域或者放宽报酬条件试试。气泡越大，说明那一带现在越缺人手。
                  </p>
                  <button
                    onClick={() => {
                      setZone(null);
                      setCat("全部");
                      setMinReward(0);
                    }}
                    className="mt-2 border border-ink/25 px-4 py-2 font-sans text-[12.5px] transition-colors hover:border-ink hover:bg-ink hover:text-paper"
                  >
                    清除筛选
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 区域速览 */}
        <div className="mt-8 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3 lg:grid-cols-5">
          {ZONES.map((z) => {
            const count = TASKS.filter((t) => t.zone === z.key && t.status !== "COMPLETED").length;
            const isOn = activeZone === z.key;
            return (
              <button
                key={z.key}
                onClick={() => setZone(zone === z.key ? null : z.key)}
                onMouseEnter={() => setHover(z.key)}
                onMouseLeave={() => setHover(null)}
                className={`group relative flex items-center justify-between px-4 py-3.5 text-left transition-colors ${
                  isOn ? "bg-ink text-paper" : "bg-paper hover:bg-paper-2"
                }`}
              >
                <span
                  className="absolute left-0 top-0 h-full w-[3px] origin-top transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-y-100"
                  style={{ background: zoneColor(z.key).dot }}
                />
                <span>
                  <span className="block font-sans text-[12.5px]">{z.name}</span>
                  <span className={`font-mono-ui text-[9px] uppercase tracking-[0.14em] ${isOn ? "opacity-55" : "text-ink-3"}`}>
                    {z.en}
                  </span>
                </span>
                <span
                  className={`font-display text-[19px] ${count > 0 ? (isOn ? "text-mustard" : "") : "text-ink-3/40"}`}
                  style={count > 0 && !isOn ? { color: zoneColor(z.key).dot } : undefined}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}

/* ---------- 单张任务票据 ---------- */

function TaskTicket({
  task,
  index,
  onHover,
}: {
  task: RelayTask;
  index: number;
  onHover: (z: string | null) => void;
}) {
  return (
    <motion.a
      href={`/order/${task.id}`}
      layout
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.04, 0.3) }}
      onMouseEnter={() => onHover(task.zone)}
      onMouseLeave={() => onHover(null)}
      className="group relative block px-5 py-4 transition-colors hover:bg-paper-2/70"
    >
      {/* 左侧强调条 */}
      <span
        className="absolute left-0 top-0 h-full w-[3px] origin-top scale-y-0 bg-brick transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-y-100"
      />

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono-ui text-[9px] tracking-[0.16em] text-ink-3">{task.code}</span>
            {task.status !== "OPEN" && (
              <Tag tone={task.status === "ACCEPTED" ? "mustard" : "lilac"}>
                {task.status === "ACCEPTED" ? "已被接单" : "进行中"}
              </Tag>
            )}
          </div>
          <div className="mt-1.5 font-sans text-[14.5px] leading-snug transition-colors group-hover:text-brick">
            {task.title}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-ui text-[10px] text-ink-3">
            <span className="flex items-center gap-1.5">
              <span className="text-brick">取</span>
              {getLocation(task.pickupId)?.name}
            </span>
            <span className="text-ink-3/40">→</span>
            <span className="flex items-center gap-1.5">
              <span className="text-forest">送</span>
              {getLocation(task.deliveryId)?.name}
            </span>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div className="font-display text-[26px] leading-none text-brick">¥{task.reward}</div>
          <div className="mt-1.5 font-mono-ui text-[9.5px] text-ink-3">{task.deadline}</div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {task.items.map((it) => (
          <span
            key={it.name}
            className="inline-flex items-center gap-1.5 border border-line px-2 py-[3px] font-mono-ui text-[10px] text-ink-3"
          >
            {it.name}
            {it.count > 1 && <span className="text-ink-3/60">×{it.count}</span>}
          </span>
        ))}
        {task.items.flatMap((i) => i.tags).map((tg) => (
          <Tag key={tg} tone="brick">{tg}</Tag>
        ))}
      </div>
    </motion.a>
  );
}
