"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { Tag, Stamp, Reveal, StatCell, SectionNum, RelayButton } from "@/components/ui";
import {
  APPEALS,
  TRANSACTIONS,
  ADMINS,
  STUDENTS,
  TASKS,
  getStudent,
} from "@/lib/campus";
import { decideAppeal, useLiveOps } from "@/lib/live-ops";
import { useSession } from "@/lib/auth";
import { APPEAL_STATUS_TEXT } from "@/lib/constants";
import { LoadMore } from "@/components/LoadMore";
import { useLoadMore } from "@/lib/use-load-more";

/* ============================================================
   管理台 —— 真实 Appeal / Transaction / Administrator 投影
   ============================================================ */

const STATUS_TONE: Record<string, "brick" | "forest" | "mustard" | "lilac" | "default"> = {
  PENDING: "mustard",
  APPROVED: "forest",
  REJECTED: "brick",
  PENDING_COMPENSATION: "lilac",
};

export function AdminConsole() {
  const { user } = useSession();
  /* 按当前登录的管理员账号取本人信息 */
  const admin = ADMINS.find((a) => a.username === user?.id);
  const { appealDecisionOf, submittedAppeals } = useLiveOps();
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED" | "PENDING_COMPENSATION">(
    "ALL",
  );
  const [sel, setSel] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  /* 数据库快照 + 用户新提交的申诉（按创建时间倒序，新的在最前） */
  const allAppeals = useMemo(() => {
    const live = submittedAppeals.map((a) => ({
      id: a.id,
      appellantId: a.appellantId,
      targetTransactionId: a.targetTransactionId,
      targetCreditId: a.targetCreditId,
      reason: a.reason,
      evidence: a.evidence,
      createdAt: a.createdAt,
      status: a.status,
      reviewerId: a.reviewerId,
      resolution: a.resolution,
      reviewedAt: a.reviewedAt,
    }));
    return [...live, ...APPEALS].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [submittedAppeals]);

  const list = useMemo(
    () => (filter === "ALL" ? allAppeals : allAppeals.filter((a) => a.status === filter)),
    [allAppeals, filter],
  );

  /* 分页加载：切换状态筛选时回到第一页 */
  const paged = useLoadMore(list, filter);
  const current = allAppeals.find((a) => a.id === sel) ?? paged.visible[0];

  /* 本地处理结论覆盖数据库快照 */
  const decision = current ? appealDecisionOf(current.id) : null;
  const effectiveStatus = decision ? decision.status : current?.status;
  const effectiveResolution = decision ? decision.resolution : current?.resolution;
  const effectiveReviewer = decision ? decision.reviewerId : current?.reviewerId;
  const effectiveReviewedAt = decision ? decision.reviewedAt : current?.reviewedAt;

  const stats = useMemo(
    () => ({
      pending: allAppeals.filter((a) => a.status === "PENDING").length,
      approved: allAppeals.filter((a) => a.status === "APPROVED").length,
      rejected: allAppeals.filter((a) => a.status === "REJECTED").length,
      comp: allAppeals.filter((a) => a.status === "PENDING_COMPENSATION").length,
    }),
    [allAppeals],
  );

  const txById = useMemo(() => new Map(TRANSACTIONS.map((t) => [t.id, t])), []);

  const apply = (
    status: "APPROVED" | "REJECTED" | "PENDING_COMPENSATION",
    resolution: string,
  ) => {
    if (!current) return;
    decideAppeal(current.id, status, resolution, admin?.username ?? "admin");
    setNotice(
      `已记录处理结论：${
        status === "APPROVED"
          ? "申诉成立，恢复被扣信誉分"
          : status === "REJECTED"
            ? "申诉不成立，维持原判定"
            : "成立但补偿待余额可用时执行"
      }`,
    );
  };

  return (
    <main className="min-h-svh bg-paper pt-16">
      <Nav />
      <div className="mx-auto max-w-[1600px] px-5 py-8 sm:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6 sm:gap-6">
            <div>
              <SectionNum n="06" label="申诉管理台" en="Appeal Desk" />
              <h1 className="mt-4 font-display text-[clamp(24px,6vw,52px)] leading-none">
                {admin?.name ?? "管理员"}
                <span className="ml-4 font-mono-ui text-[13px] tracking-[0.2em] text-ink-3">
                  {admin?.username}
                </span>
              </h1>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-4 sm:gap-8">
              <StatCell label="Pending 待审" value={stats.pending} tone="mustard" />
              <StatCell label="Approved 通过" value={stats.approved} tone="forest" />
              <StatCell label="Rejected 驳回" value={stats.rejected} tone="brick" />
              <StatCell label="Compensation 待补偿" value={stats.comp} tone="lilac" />
            </div>
          </div>
        </Reveal>

        <div className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
          {(["ALL", "PENDING", "APPROVED", "REJECTED", "PENDING_COMPENSATION"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`relative shrink-0 whitespace-nowrap px-4 py-3 font-mono-ui text-[11px] uppercase tracking-[0.08em] transition-colors sm:tracking-[0.15em] ${
                filter === k ? "text-ink" : "text-ink-3 hover:text-ink"
              }`}
            >
              {k === "ALL" ? "全部" : k === "PENDING_COMPENSATION" ? "待补偿" : k}
              {filter === k && (
                <motion.span
                  layoutId="admin-underline"
                  className="absolute inset-x-0 -bottom-px h-[2px] bg-brick"
                />
              )}
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_420px]">
          {/* 申诉列表 */}
          <div className="min-w-0 border border-line bg-paper">
            <div className="border-b border-line px-4 py-3.5 sm:px-5">
              <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
                Appeal · {list.length} records
              </span>
            </div>
            <div className="divide-y divide-line lg:max-h-[640px] lg:overflow-y-auto">
              {              paged.visible.map((a) => {
                const who = getStudent(a.appellantId);
                const d = appealDecisionOf(a.id);
                const st = d ? d.status : a.status;
                const active = current?.id === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSel(a.id)}
                    className={`flex w-full items-center gap-3 px-4 py-4 text-left transition-colors sm:gap-4 sm:px-5 ${
                      active ? "bg-paper-2" : "hover:bg-paper-2/60"
                    }`}
                  >
                    <span className="font-mono-ui text-[10px] text-ink-3">#{a.id}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-sans text-[13.5px]">{a.reason}</div>
                      <div className="mt-0.5 font-mono-ui text-[10px] text-ink-3">
                        {a.appellantId} · {who?.name ?? "—"} · {a.createdAt}
                      </div>
                    </div>
                    <Tag tone={STATUS_TONE[st]}>{APPEAL_STATUS_TEXT[st] ?? st}</Tag>
                  </button>
                );
              })}
              <LoadMore
                shown={paged.shown}
                total={paged.total}
                onMore={paged.loadMore}
                onAll={paged.loadAll}
                variant="desktop"
              />
            </div>
          </div>

          {/* 申诉详情 */}
          <div className="min-w-0 border border-line bg-paper p-4 sm:p-6">
            <AnimatePresence mode="wait">
              {current && (
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35 }}
                >
                  <div className="flex items-center justify-between">
                    <Stamp text={`APPEAL #${current.id}`} color="var(--color-brick)" />
                    <Tag tone={STATUS_TONE[effectiveStatus ?? ""]}>
                      {APPEAL_STATUS_TEXT[effectiveStatus ?? ""] ?? effectiveStatus}
                    </Tag>
                  </div>

                  <h2 className="mt-5 font-display text-xl leading-snug">{current.reason}</h2>

                  <dl className="mt-5 space-y-2 font-mono-ui text-[11.5px]">
                    <Row k="appellant_id" v={current.appellantId} />
                    <Row k="target_credit_ledger_id" v={String(current.targetCreditId ?? "—")} />
                    <Row k="target_transaction_id" v={String(current.targetTransactionId ?? "—")} />
                    <Row k="created_at" v={current.createdAt} />
                    <Row k="reviewer_id" v={effectiveReviewer || "—"} />
                    <Row k="reviewed_at" v={effectiveReviewedAt || "—"} />
                  </dl>

                  {current.evidence && (
                    <div className="mt-5 border-t border-line pt-4">
                      <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
                        Evidence 证据
                      </span>
                      <p className="mt-2 font-sans text-[13px] leading-relaxed text-ink-3">
                        {current.evidence}
                      </p>
                    </div>
                  )}

                  {current.targetTransactionId && txById.get(current.targetTransactionId) && (
                    <div className="mt-5 border-t border-line pt-4">
                      <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
                        Target Transaction 关联交易
                      </span>
                      <p className="mt-2 font-mono-ui text-[11.5px]">
                        #{current.targetTransactionId} · {txById.get(current.targetTransactionId)!.type} ·{" "}
                        {txById.get(current.targetTransactionId)!.desc}
                      </p>
                    </div>
                  )}

                  {effectiveResolution && (
                    <div className="mt-5 border-t border-line pt-4">
                      <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
                        Resolution 处理结论
                      </span>
                      <p className="mt-2 font-sans text-[13px] leading-relaxed">{effectiveResolution}</p>
                    </div>
                  )}

                  <div className="mt-6 flex flex-wrap gap-3 border-t border-line pt-5">
                    {notice && (
                      <span className="w-full border border-forest/35 bg-forest/8 px-3.5 py-2.5 font-sans text-[12.5px] text-forest">
                        {notice}
                      </span>
                    )}
                    <RelayButton
                      variant="solid"
                      className="px-5 py-2.5 text-[13px]"
                      onClick={() =>
                        apply(
                          "APPROVED",
                          "申诉成立：恢复被扣信誉分，补偿通过账本记录（APPEAL_ADJUSTMENT）。",
                        )
                      }
                    >
                      批准并补偿
                    </RelayButton>
                    <RelayButton
                      variant="outline"
                      className="px-5 py-2.5 text-[13px]"
                      onClick={() => apply("REJECTED", "申诉不成立：维持原判定，申诉结束。")}
                    >
                      驳回申诉
                    </RelayButton>
                    <RelayButton
                      variant="ghost"
                      className="px-5 py-2.5 text-[13px]"
                      onClick={() =>
                        apply("PENDING_COMPENSATION", "申诉成立，补偿待余额可用时执行。")
                      }
                    >
                      标记待补偿
                    </RelayButton>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* 全库概览 */}
        <Reveal>
          <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            <OverviewCard title="Task 委托" count={TASKS.length} note="17 张表的核心业务表" />
            <OverviewCard title="Student 学生" count={STUDENTS.length} note="含余额 / 冻结 / 信誉" />
            <OverviewCard title="Transaction 交易" count={TRANSACTIONS.length} note="FREEZE / SETTLEMENT / REFUND" />
            <OverviewCard title="Appeal 申诉" count={APPEALS.length} note="信用分与资金申诉" />
          </div>
        </Reveal>
      </div>

      <Footer />
    </main>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 border-b border-line/60 pb-1.5">
      <dt className="min-w-0 break-all text-[10.5px] text-ink-3 sm:text-[11.5px]">{k}</dt>
      <dd className="max-w-full break-all text-right text-ink sm:truncate">{v}</dd>
    </div>
  );
}

function OverviewCard({
  title,
  count,
  note,
}: {
  title: string;
  count: number;
  note: string;
}) {
  return (
    <div className="border border-line bg-paper p-3.5 sm:p-5">
      <span className="font-mono-ui text-[10px] uppercase tracking-[0.14em] text-ink-3 sm:tracking-[0.2em]">{title}</span>
      <div className="mt-2 font-display text-[28px] leading-none text-brick sm:text-[38px]">{count}</div>
      <p className="mt-2 font-sans text-[11.5px] leading-[1.6] text-ink-3 sm:text-[12px]">{note}</p>
    </div>
  );
}
