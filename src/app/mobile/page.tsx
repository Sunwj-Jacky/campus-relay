"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ISearch,
  ILocationDot,
  IMapPin,
  IAdd,
  IWallet,
  IShieldCheck,
  IBook,
  IHeadset,
  IPackage,
  IClock,
} from "./icons";
import { TASKS, getLocation } from "@/lib/campus";
import { LoadMore } from "@/components/LoadMore";
import { useLoadMore } from "@/lib/use-load-more";
import { HOME_RULES, HOME_RULES_DOC, HOME_RULES_SUMMARY } from "@/lib/policy-content";
import { MPolicySheet } from "./policy-sheet";

/* ============================================================
   手机端首页 —— 简化版
   品牌红头部（位置 + 搜索）→ 白底服务入口网格 → 精选待接任务
   规则说明：首页只给一句话摘要，点开才看要点与完整条款
   ============================================================ */

const FILTERS = ["全部", "书籍", "快递", "学习资料", "文具", "日用品"];

export default function MobileHome() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("全部");
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <>
      {/* 品牌红头部 */}
      <div className="m-hero pb-4">
        <div className="mx-auto max-w-[520px] px-3">
          {/* 位置 + 搜索 */}
          <div className="flex items-center gap-2 pt-3">
            <button
              type="button"
              className="flex min-h-[40px] flex-shrink-0 items-center gap-1 px-1 text-[13px] font-medium text-white/95"
              onClick={() => router.push("/mobile/hall")}
            >
              <ILocationDot size={13} />
              中关村校区
              <svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true">
                <path
                  d="m6 9 6 6 6-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <label className="m-search flex-1">
              <ISearch />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") router.push("/mobile/hall");
                }}
                placeholder="搜索物品、地点"
                enterKeyHint="search"
                aria-label="搜索物品或地点"
              />
            </label>
          </div>

          {/* 副标题 */}
          <div className="mt-3 px-1">
            <div className="text-[17px] font-semibold leading-tight">
              校园很大，帮忙可以很近
            </div>
            <div className="mt-1 text-[12px] text-white/75">
              帮你代领、代取、代送，从发布到确认全程留痕
            </div>
          </div>
        </div>
      </div>

      {/* 服务入口网格 */}
      <div className="mx-auto max-w-[520px]">
        <div className="m-card m-card-pad mt-3 grid grid-cols-4 gap-y-4">
          <Entry icon={<IMapPin size={22} />} label="附近接单" href="/mobile/hall" />
          <Entry icon={<IAdd size={22} />} label="发布委托" href="/mobile/publish" />
          <Entry icon={<IPackage size={22} />} label="我的委托" href="/mobile/mine/published" />
          <Entry icon={<IWallet size={22} />} label="我的钱包" href="/mobile/mine/wallet" />
          <Entry icon={<IShieldCheck size={22} />} label="信誉分" href="/mobile/mine/credit" />
          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className="flex flex-col items-center gap-1.5"
          >
            <span className="flex h-[42px] w-[42px] items-center justify-center rounded-[14px] bg-[#fff1ef] text-[#e5483f]">
              <IBook size={22} />
            </span>
            <span className="text-[11.5px] text-[#252525]">平台规则</span>
          </button>
          <Entry icon={<IClock size={22} />} label="申诉流程" href="/mobile/appeal" />
          <Entry icon={<IHeadset size={22} />} label="联系客服" href="/mobile/mine/contact" />
        </div>
      </div>

      {/* 平台规则摘要 —— 首页只放一句话，点开才看细节 */}
      <div className="mx-auto max-w-[520px]">
        <button
          type="button"
          onClick={() => setRulesOpen(true)}
          className="m-card m-card-pad mt-3 flex w-full items-start gap-2.5 text-left"
        >
          <span className="mt-[3px] flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-[5px] bg-[#fff1ef] text-[#e5483f]">
            <IBook size={12} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12.5px] font-medium text-[#252525]">平台规则</span>
            <span className="mt-1 block text-[11.5px] leading-[1.75] text-[#888]">{HOME_RULES}</span>
            <span className="mt-1.5 inline-flex items-center text-[11.5px] text-[#e5483f]">
              查看完整规则 ›
            </span>
          </span>
        </button>
      </div>

      {/* 精选待接任务 */}
      <div className="mx-auto max-w-[520px]">
        <div className="flex items-baseline justify-between px-4 pb-1 pt-5">
          <div className="m-title">精选待接任务</div>
          <Link href="/mobile/hall" className="inline-flex min-h-[40px] items-center text-[12px] text-[#e5483f]">
            查看全部 ›
          </Link>
        </div>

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
        </div>

        <FeaturedList cat={cat} q={q} />
      </div>

      <div className="h-4" />

      {/* 平台规则抽屉：默认 3 条要点，可展开完整条款 */}
      <MPolicySheet
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        doc={HOME_RULES_DOC}
        summary={HOME_RULES_SUMMARY}
      />
    </>
  );
}

/* ---------- 服务入口 ---------- */

function Entry({
  icon,
  label,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  href: string;
}) {
  return (
    <Link href={href} className="flex flex-col items-center gap-1.5">
      <span className="flex h-[42px] w-[42px] items-center justify-center rounded-[14px] bg-[#fff1ef] text-[#e5483f]">
        {icon}
      </span>
      <span className="text-[11.5px] text-[#252525]">{label}</span>
    </Link>
  );
}

/* ---------- 精选任务列表 ---------- */

function FeaturedList({ cat, q }: { cat: string; q: string }) {
  const list = useMemo(() => {
    return TASKS.filter((t) => {
      if (t.status === "COMPLETED") return false;
      if (cat !== "全部" && !t.items.some((i) => i.category === cat)) return false;
      if (q.trim()) {
        const s = q.trim().toLowerCase();
        const hit =
          t.title.toLowerCase().includes(s) ||
          t.items.some((i) => i.name.toLowerCase().includes(s));
        if (!hit) return false;
      }
      return true;
    }).sort((a, b) => b.reward - a.reward);
  }, [cat, q]);

  /* 分页加载：筛选条件变化时自动回到第一页 */
  const paged = useLoadMore(list, `${cat}|${q}`);

  if (list.length === 0) {
    return (
      <div className="m-empty">
        <div className="m-empty-title">暂时没有匹配的任务</div>
        <div className="m-empty-sub">换个分类或关键词试试</div>
      </div>
    );
  }

  return (
    <div>
      {paged.visible.map((t) => (
        <TaskRow key={t.id} task={t} />
      ))}
      <LoadMore
        shown={paged.shown}
        total={paged.total}
        onMore={paged.loadMore}
        onAll={paged.loadAll}
      />
    </div>
  );
}

/* ---------- 单条任务 ---------- */

function TaskRow({ task }: { task: (typeof TASKS)[number] }) {
  const from = getLocation(task.pickupId);
  const to = getLocation(task.deliveryId);
  const itemNames = task.items.map((i) => i.name).join("、");

  return (
    <Link href={`/mobile/order/${task.id}`} className="m-task">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14.5px] font-medium leading-snug">{task.title}</div>
          <div className="m-task-route">
            <span className="truncate">{from?.name ?? "—"}</span>
            <span className="flex-shrink-0 text-[#c9c9c9]">→</span>
            <span className="truncate">{to?.name ?? "—"}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="m-tag m-tag-gray">{itemNames || "物品待定"}</span>
            {task.items.flatMap((i) => i.tags).slice(0, 2).map((tg) => (
              <span key={tg} className="m-tag m-tag-red">
                {tg}
              </span>
            ))}
            {task.status !== "OPEN" && (
              <span className="m-tag m-tag-orange">
                {task.status === "ACCEPTED" ? "已被接单" : "进行中"}
              </span>
            )}
          </div>
          <div className="mt-1.5 text-[11.5px] text-[#aaa]">截止 {task.deadline}</div>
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
