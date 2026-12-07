"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CampusMap } from "@/components/CampusMap";
import { LoadMore } from "@/components/LoadMore";
import { useLoadMore } from "@/lib/use-load-more";
import { TASKS, getLocation, ZONES } from "@/lib/campus";
import { ISearch, IMapPin, IClock } from "../icons";

/* ============================================================
   手机端接单大厅
   地图组件完全复用桌面端 —— 不改动任何地图源码与数据逻辑
   ============================================================ */

const FILTERS = ["全部", "书籍", "快递", "学习资料", "文具", "日用品"];
const REWARD_STEPS = [0, 8, 12, 16];

export default function MobileHall() {
  const [cat, setCat] = useState("全部");
  const [zone, setZone] = useState<string | null>(null);
  const [minReward, setMinReward] = useState(0);
  const [q, setQ] = useState("");
  const [view, setView] = useState<"map" | "list">("list");

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return TASKS.filter((t) => {
      if (t.status === "COMPLETED") return false;
      if (zone && t.zone !== zone) return false;
      if (minReward > 0 && t.reward < minReward) return false;
      if (cat !== "全部" && !t.items.some((i) => i.category === cat)) return false;
      if (s) {
        const from = getLocation(t.pickupId)?.name ?? "";
        const to = getLocation(t.deliveryId)?.name ?? "";
        const hit =
          t.title.toLowerCase().includes(s) ||
          t.items.some((i) => i.name.toLowerCase().includes(s)) ||
          from.toLowerCase().includes(s) ||
          to.toLowerCase().includes(s);
        if (!hit) return false;
      }
      return true;
    }).sort((a, b) => b.reward - a.reward);
  }, [cat, zone, minReward, q]);

  const clearFilters = () => {
    setZone(null);
    setCat("全部");
    setMinReward(0);
    setQ("");
  };

  /* 分页加载：筛选条件变化时自动回到第一页 */
  const paged = useLoadMore(filtered, `${cat}|${zone}|${minReward}|${q}`);

  return (
    <>
      {/* 搜索头 */}
      <div className="m-hero pb-3">
        <div className="mx-auto max-w-[520px] px-3 pt-3">
          <div className="flex items-center gap-2">
            <label className="m-search flex-1">
              <ISearch />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="搜索物品或取送地点"
                aria-label="搜索委托"
              />
            </label>
            <button
              type="button"
              onClick={() => setView((v) => (v === "list" ? "map" : "list"))}
              className="flex h-[40px] flex-shrink-0 items-center gap-1 rounded-full bg-white/20 px-3 text-[12.5px] text-white"
            >
              <IMapPin size={14} />
              {view === "list" ? "地图" : "列表"}
            </button>
          </div>

          {/* 地图/列表 切换 */}
          <div className="mt-3 flex gap-2 text-[12.5px]">
            <button
              type="button"
              onClick={() => setView("list")}
              className={`min-h-[40px] rounded-full px-3.5 py-1 ${
                view === "list" ? "bg-white font-medium text-[#e5483f]" : "text-white/80"
              }`}
            >
              任务列表
            </button>
            <button
              type="button"
              onClick={() => setView("map")}
              className={`min-h-[40px] rounded-full px-3.5 py-1 ${
                view === "map" ? "bg-white font-medium text-[#e5483f]" : "text-white/80"
              }`}
            >
              校园地图
            </button>
          </div>
        </div>
      </div>

      {/* 筛选 chips */}
      <div className="m-chips">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            data-on={cat === f ? "1" : "0"}
            className="m-chip"
            onClick={() => setCat(f)}
          >
            {f}
          </button>
        ))}
        <span className="w-px flex-shrink-0 self-stretch bg-[#eee]" />
        {REWARD_STEPS.map((v) => (
          <button
            key={v}
            type="button"
            data-on={minReward === v ? "1" : "0"}
            className="m-chip"
            onClick={() => setMinReward(v)}
          >
            {v === 0 ? "不限" : `¥${v}+`}
          </button>
        ))}
      </div>

      {/* 区域选择 */}
      <div className="m-chips !border-b-0">
        <button
          type="button"
          data-on={zone === null ? "1" : "0"}
          className="m-chip"
          onClick={() => setZone(null)}
        >
          全部区域
        </button>
        {ZONES.map((z) => (
          <button
            key={z.key}
            type="button"
            data-on={zone === z.key ? "1" : "0"}
            className="m-chip"
            onClick={() => setZone(zone === z.key ? null : z.key)}
          >
            {z.name}
            <span className="ml-1 opacity-60">
              {TASKS.filter((t) => t.zone === z.key && t.status !== "COMPLETED").length}
            </span>
          </button>
        ))}
      </div>

      {/* 结果计数 */}
      <div className="px-4 py-2 text-[12px] text-[#999]">
        {filtered.length} 单待接
        {(zone || cat !== "全部" || minReward > 0 || q) && (
          <button
            type="button"
            onClick={clearFilters}
            className="ml-2 text-[#e5483f] underline underline-offset-2"
          >
            清除筛选
          </button>
        )}
      </div>

      {/* 地图视图 */}
      {view === "map" && (
        <div className="mx-auto max-w-[520px] px-3">
          <div className="overflow-hidden rounded-[12px] border border-[#eee] bg-white">
            <div className="h-[300px] w-full">
              <CampusMap
                showBubbles
                interactive
                onBubbleClick={(z) => setZone(zone === z ? null : z)}
                highlightZone={zone}
              />
            </div>
          </div>
          <div className="px-1 py-2 text-[11.5px] text-[#aaa]">
            地图气泡显示该区域待接单量，点击气泡可筛选该区域。
          </div>
        </div>
      )}

      {/* 列表 */}
      <div className="mx-auto max-w-[520px]">
        {filtered.length === 0 ? (
          <div className="m-empty">
            <div className="m-empty-title">这一片暂时没有单子</div>
            <div className="m-empty-sub">
              换个区域或者放宽报酬条件试试。气泡越大，说明那一带现在越缺人手。
            </div>
            <button type="button" onClick={clearFilters} className="m-btn m-btn-red-soft">
              清除筛选
            </button>
          </div>
        ) : (
          <>
            {paged.visible.map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
            <LoadMore
              shown={paged.shown}
              total={paged.total}
              onMore={paged.loadMore}
              onAll={paged.loadAll}
            />
          </>
        )}
      </div>

      <div className="h-4" />
    </>
  );
}

function TaskRow({ task }: { task: (typeof TASKS)[number] }) {
  const from = getLocation(task.pickupId);
  const to = getLocation(task.deliveryId);

  return (
    <Link href={`/mobile/order/${task.id}`} className="m-task">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-[14.5px] font-medium leading-snug">{task.title}</span>
            {task.status !== "OPEN" && (
              <span className="m-tag m-tag-orange !px-1.5 !py-0">
                {task.status === "ACCEPTED" ? "已被接单" : "进行中"}
              </span>
            )}
          </div>

          <div className="m-task-route">
            <span className="truncate">取 {from?.name ?? "—"}</span>
            <span className="flex-shrink-0 text-[#c9c9c9]">·</span>
            <span className="truncate">送 {to?.name ?? "—"}</span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {task.items.map((it) => (
              <span key={it.id} className="m-tag m-tag-gray">
                {it.name}
                {it.count > 1 ? ` ×${it.count}` : ""}
              </span>
            ))}
            {task.items.flatMap((i) => i.tags).slice(0, 2).map((tg) => (
              <span key={tg} className="m-tag m-tag-red">
                {tg}
              </span>
            ))}
          </div>

          <div className="mt-1.5 flex items-center gap-1 text-[11.5px] text-[#aaa]">
            <IClock size={12} />
            截止 {task.deadline}
          </div>
        </div>

        <div className="flex-shrink-0 text-right">
          <div className="m-task-price">
            <small>¥</small>
            {task.reward}
          </div>
          <div className="mt-1 text-[11px] text-[#aaa]">模拟币</div>
        </div>
      </div>
    </Link>
  );
}
