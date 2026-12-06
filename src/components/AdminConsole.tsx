"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Nav } from "@/components/Nav";
import { Tag, Stamp, Reveal, StatCell, SectionNum, RelayButton } from "@/components/ui";
import {
  APPEALS,
  TRANSACTIONS,
  ADMINS,
  STUDENTS,
  TASKS,
  getStudent,
} from "@/lib/campus";

/* ============================================================
   管理台 —— 真实 Appeal / Transaction / Administrator 投影
   ============================================================ */

const STATUS_TONE: Record<string, "brick" | "forest" | "mustard" | "lilac" | "default"> = {
  PENDING: "mustard",
  APPROVED: "forest",
  REJECTED: "brick",
  PENDING_COMPENSATION: "lilac",
};

export function AdminConsole({ adminId }: { adminId: number }) {
  const admin = ADMINS.find((a) => a.id === adminId);
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED" | "PENDING_COMPENSATION">(
    "ALL",
  );
  const [sel, setSel] = useState<number | null>(null);

  const list = useMemo(
    () => (filter === "ALL" ? APPEALS : APPEALS.filter((a) => a.status === filter)),
    [filter],
  );
  const current = APPEALS.find((a) => a.id === sel) ?? list[0];

  const stats = useMemo(
    () => ({
      pending: APPEALS.filter((a) => a.status === "PENDING").length,
      approved: APPEALS.filter((a) => a.status === "APPROVED").length,
      rejected: APPEALS.filter((a) => a.status === "REJECTED").length,
      comp: APPEALS.filter((a) => a.status === "PENDING_COMPENSATION").length,
    }),
    [],
  );

  const txById = useMemo(() => new Map(TRANSACTIONS.map((t) => [t.id, t])), []);

  return (
    <main className="min-h-svh bg-paper pt-16">
      <Nav />
      <div className="mx-auto max-w-[1600px] px-5 py-8 sm:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-6">
            <div>
              <SectionNum n="06" label="申诉管理台" en="Appeal Desk" />
              <h1 className="mt-4 font-display text-[clamp(30px,4.5vw,52px)] leading-none">
                {admin?.name ?? "管理员"}
                <span className="ml-4 font-mono-ui text-[13px] tracking-[0.2em] text-ink-3">
                  {admin?.username}
                </span>
              </h1>
            </div>
            <div className="flex flex-wrap gap-8">
              <StatCell label="Pending 待审" value={stats.pending} tone="mustard" />
              <StatCell label="Approved 通过" value={stats.approved} tone="forest" />
              <StatCell label="Rejected 驳回" value={stats.rejected} tone="brick" />
              <StatCell label="Compensation 待补偿" value={stats.comp} tone="lilac" />
            </div>
          </div>
        </Reveal>

        <div className="mt-6 flex flex-wrap gap-1 border-b border-line">
          {(["ALL", "PENDING", "APPROVED", "REJECTED", "PENDING_COMPENSATION"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`relative px-4 py-3 font-mono-ui text-[11px] uppercase tracking-[0.15em] transition-colors ${
                filter === k ? "text-ink" : "text-ink-3 hover:text-ink"
              }`}
            >
              {k === "ALL" ? "全部" : k}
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
          <div className="border border-line bg-paper">
            <div className="border-b border-line px-5 py-3.5">
              <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
                Appeal · {list.length} records
              </span>
            </div>
            <div className="max-h-[640px] divide-y divide-line overflow-y-auto">
              {list.map((a) => {
                const who = getStudent(a.appellantId);
                const active = current?.id === a.id;
                return (
                  <button
                    key={a.id}
                    onClick={() => setSel(a.id)}
                    className={`flex w-full items-center gap-4 px-5 py-4 text-left transition-colors ${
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
                    <Tag tone={STATUS_TONE[a.status]}>{a.status}</Tag>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 申诉详情 */}
          <div className="border border-line bg-paper p-6">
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
                    <Tag tone={STATUS_TONE[current.status]}>{current.status}</Tag>
                  </div>

                  <h2 className="mt-5 font-display text-xl leading-snug">{current.reason}</h2>

                  <dl className="mt-5 space-y-2 font-mono-ui text-[11.5px]">
                    <Row k="appellant_id" v={current.appellantId} />
                    <Row k="target_credit_ledger_id" v={String(current.targetCreditId ?? "—")} />
                    <Row k="target_transaction_id" v={String(current.targetTransactionId ?? "—")} />
                    <Row k="created_at" v={current.createdAt} />
                    <Row k="reviewer_id" v={current.reviewerId || "—"} />
                    <Row k="reviewed_at" v={current.reviewedAt || "—"} />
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

                  {current.resolution && (
                    <div className="mt-5 border-t border-line pt-4">
                      <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
                        Resolution 处理结论
                      </span>
                      <p className="mt-2 font-sans text-[13px] leading-relaxed">{current.resolution}</p>
                    </div>
                  )}

                  <div className="mt-6 flex flex-wrap gap-3 border-t border-line pt-5">
                    <RelayButton variant="solid" className="px-5 py-2.5 text-[13px]">
                      批准并补偿
                    </RelayButton>
                    <RelayButton variant="outline" className="px-5 py-2.5 text-[13px]">
                      驳回申诉
                    </RelayButton>
                    <RelayButton variant="ghost" className="px-5 py-2.5 text-[13px]">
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
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <OverviewCard title="Task 委托" count={TASKS.length} note="17 张表的核心业务表" />
            <OverviewCard title="Student 学生" count={STUDENTS.length} note="含余额 / 冻结 / 信誉" />
            <OverviewCard title="Transaction 交易" count={TRANSACTIONS.length} note="FREEZE / SETTLEMENT / REFUND" />
            <OverviewCard title="Appeal 申诉" count={APPEALS.length} note="信用分与资金申诉" />
          </div>
        </Reveal>
      </div>
    </main>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line/60 pb-1.5">
      <dt className="shrink-0 text-ink-3">{k}</dt>
      <dd className="truncate text-right text-ink">{v}</dd>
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
    <div className="border border-line bg-paper p-5">
      <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">{title}</span>
      <div className="mt-2 font-display text-[38px] leading-none text-brick">{count}</div>
      <p className="mt-2 font-sans text-[12px] text-ink-3">{note}</p>
    </div>
  );
}
