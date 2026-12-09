"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Tag, Stamp, SectionNum, StatCell, RelayButton } from "@/components/ui";
import { APPEALS, TRANSACTIONS, CREDITS, getStudent } from "@/lib/campus";
import { useSession } from "@/lib/auth";
import { useCurrentAccount } from "@/lib/use-current-account";
import { decideAppeal, useLiveOps } from "@/lib/live-ops";
import { APPEAL_STATUS_TEXT, TX_TYPE_TEXT } from "@/lib/constants";
import { AppealComposer } from "@/components/AppealComposer";
import { LoadMore } from "@/components/LoadMore";
import { useLoadMore } from "@/lib/use-load-more";

/* ============================================================
   申诉与记录 —— 桌面端
   对应 Appeal / AppealCredit / CreditLedger 表
   管理员可在此处理申诉；普通用户查看自己的申诉记录。
   ============================================================ */

const STATUS_TONE: Record<string, "brick" | "forest" | "mustard" | "lilac" | "default"> = {
  PENDING: "mustard",
  APPROVED: "forest",
  REJECTED: "brick",
  PENDING_COMPENSATION: "lilac",
};

const STATUS_TEXT: Record<string, string> = {
  PENDING: "待处理",
  APPROVED: "申诉成立",
  REJECTED: "申诉不成立",
  PENDING_COMPENSATION: "需补充材料",
};

type Filter = "ALL" | "PENDING" | "APPROVED" | "REJECTED" | "PENDING_COMPENSATION";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "ALL", label: "全部" },
  { key: "PENDING", label: "待处理" },
  { key: "APPROVED", label: "申诉成立" },
  { key: "REJECTED", label: "申诉不成立" },
  { key: "PENDING_COMPENSATION", label: "需补充材料" },
];

export function AppealDesk() {
  const { user } = useSession();
  const account = useCurrentAccount();
  const { appealDecisionOf, submittedAppeals } = useLiveOps();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [sel, setSel] = useState<number | null>(null);

  /* 参与业务的用户主码（管理员用自己关联的用户账户） */
  const myId = account?.studentId ?? null;

  /* 数据库快照 + 本次演示中用户新提交的申诉 */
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

  /* 管理员看全部，普通用户只看自己的 */
  const scoped = useMemo(() => {
    if (!user) return allAppeals;
    if (user.role === "admin") return allAppeals;
    return allAppeals.filter((a) => a.appellantId === myId);
  }, [user, allAppeals, myId]);

  const list = useMemo(
    () => (filter === "ALL" ? scoped : scoped.filter((a) => a.status === filter)),
    [scoped, filter],
  );

  /* 分页加载：切换状态筛选时回到第一页 */
  const paged = useLoadMore(list, filter);
  const current = scoped.find((a) => a.id === sel) ?? paged.visible[0];
  const decision = current ? appealDecisionOf(current.id) : null;

  /* 生效状态：本地处理结论优先于数据库快照 */
  const effectiveStatus = decision ? decision.status : current?.status;
  const effectiveResolution = decision ? decision.resolution : current?.resolution;
  const effectiveReviewer = decision ? decision.reviewerId : current?.reviewerId;
  const effectiveReviewedAt = decision ? decision.reviewedAt : current?.reviewedAt;

  const txById = useMemo(() => new Map(TRANSACTIONS.map((t) => [t.id, t])), []);

  const stats = useMemo(
    () => ({
      total: scoped.length,
      pending: scoped.filter((a) => a.status === "PENDING").length,
      approved: scoped.filter((a) => a.status === "APPROVED").length,
      rejected: scoped.filter((a) => a.status === "REJECTED").length,
    }),
    [scoped],
  );

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-6">
        <div>
          <SectionNum n="07" label="申诉与记录" en="Appeal & Records" />
          <h1 className="mt-4 font-display text-[clamp(24px,5vw,44px)] leading-none">
            申诉与记录
          </h1>
          <p className="mt-3 max-w-[46rem] font-sans text-[13.5px] leading-[1.9] text-ink-3">
            申诉针对已经记入信誉记录的扣减，或对订单处理结果有异议的事项提出。管理员核实后既可以作出结论，
            也可以直接写一句话回复你；结论与处理人都会留痕。
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-4">
          <StatCell label="Total 全部" value={stats.total} />
          <StatCell label="Pending 待审" value={stats.pending} tone="mustard" />
          <StatCell label="Approved 通过" value={stats.approved} tone="forest" />
          <StatCell label="Rejected 驳回" value={stats.rejected} tone="brick" />
        </div>
      </div>

      {/* 发起申诉 —— 管理员与普通用户都可以提交 */}
      <div className="mt-6">
        {user && myId ? (
          <AppealComposer userId={myId} />
        ) : (
          <div className="border border-ink/15 bg-paper p-5">
            <div className="font-display text-[15px]">发起申诉</div>
            <p className="mt-1.5 font-sans text-[12.5px] leading-relaxed text-ink-3">
              登录后可以提交申诉内容，管理员核实后会给出处理结论。
            </p>
            <Link
              href="/login?next=/my-relay/appeal"
              className="mt-4 inline-flex min-h-[46px] items-center justify-center bg-ink px-6 py-3 font-sans text-[13px] text-paper"
            >
              去登录
            </Link>
          </div>
        )}
      </div>

      {/* 状态筛选 */}
      <div className="no-scrollbar mt-6 -mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`relative shrink-0 whitespace-nowrap px-4 py-3 font-mono-ui text-[11px] uppercase tracking-[0.08em] transition-colors sm:tracking-[0.15em] ${
              filter === f.key ? "text-ink" : "text-ink-3 hover:text-ink"
            }`}
          >
            {f.label}
            <span className="ml-1.5 opacity-60">
              {f.key === "ALL"
                ? scoped.length
                : scoped.filter((a) => a.status === f.key).length}
            </span>
            {filter === f.key && (
              <motion.span
                layoutId="appeal-underline"
                className="absolute inset-x-0 -bottom-px h-[2px] bg-brick"
              />
            )}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_440px]">
        {/* 申诉列表 */}
        <div className="min-w-0 border border-line bg-paper">
          <div className="border-b border-line px-4 py-3.5 sm:px-5">
            <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
              Appeal · {list.length} records
            </span>
          </div>
          <div className="divide-y divide-line lg:max-h-[620px] lg:overflow-y-auto">
            {list.length === 0 ? (
              <p className="px-6 py-16 text-center font-sans text-[14px] text-ink-3">
                该状态下暂无申诉记录
              </p>
            ) : (
              list.map((a) => {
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
              })
            )}
            {list.length > 0 && (
              <LoadMore
                shown={paged.shown}
                total={paged.total}
                onMore={paged.loadMore}
                onAll={paged.loadAll}
                variant="desktop"
              />
            )}
          </div>
        </div>

        {/* 申诉详情 */}
        <div id="appeal" className="min-w-0 scroll-mt-24 border border-line bg-paper p-4 sm:p-6">
          <AnimatePresence mode="wait">
            {current ? (
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex items-center justify-between">
                  <Stamp text={`APPEAL #${current.id}`} color="var(--color-brick)" />
                  <Tag tone={STATUS_TONE[effectiveStatus ?? ""]}>
                    {STATUS_TEXT[effectiveStatus ?? ""] ?? effectiveStatus}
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
                      #{current.targetTransactionId} ·{" "}
                      {TX_TYPE_TEXT[txById.get(current.targetTransactionId)!.type] ??
                        txById.get(current.targetTransactionId)!.type} ·{" "}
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

                {/* 处理操作：管理员可直接结论 */}
                {user?.role === "admin" ? (
                  <AdminActions appealId={current.id} reviewerId={user.studentId ?? user.id} />
                ) : (
                  <div className="mt-6 border-t border-line pt-5">
                    <p className="font-sans text-[12px] leading-relaxed text-ink-3">
                      申诉由管理员核实后处理，结论与处理人都会记录在案。
                      如需补充材料，请通过页脚的「联系方式」入口联系我们。
                    </p>
                    <Link
                      href="/guidelines/appeals"
                      className="mt-4 inline-flex min-h-[44px] items-center font-sans text-[13px] text-brick underline underline-offset-4"
                    >
                      查看完整申诉流程 ›
                    </Link>
                  </div>
                )}              </motion.div>
            ) : (
              <p className="px-4 py-16 text-center font-sans text-[14px] text-ink-3">
                左侧选择一条申诉查看详情
              </p>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 记录规则 */}
      <div className="mt-10 border border-line bg-paper p-5 sm:p-7">
        <div className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
          记录处理规则
        </div>
        <ul className="mt-4 grid gap-2 font-sans text-[13px] leading-relaxed text-ink-3 sm:grid-cols-2">
          <li>· 平台的金额口径是「累计接单报酬」，只统计因为接单完成而赚过的钱，只增不减。</li>
          <li>· 委托被一名用户接单后即锁定，发布人可取消该接单，把委托恢复为待接单状态。</li>
          <li>· 委托完成时，报酬计入接单人的累计接单报酬，不存在可被扣减的账户余额。</li>
          <li>· 管理员可对任意用户加减信誉分，也可写一句话回复申诉，调整与回复均会留痕。</li>
        </ul>
        <div className="mt-4 border-t border-line pt-4 font-mono-ui text-[10.5px] text-ink-3">
          累计处理记录 {APPEALS.length} 条 · 累计委托记录 {TRANSACTIONS.length} 条 · 参与计分的用户{" "}
          {Object.keys(CREDITS).length} 位
        </div>
      </div>
    </div>
  );
}

/* ---------- 管理员处理条 ---------- */

function AdminActions({ appealId, reviewerId }: { appealId: number; reviewerId: string }) {
  const { appealDecisionOf } = useLiveOps();
  const [result, setResult] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [reply, setReply] = useState("");
  const done = appealDecisionOf(appealId);

  const apply = (
    status: "APPROVED" | "REJECTED" | "PENDING_COMPENSATION" | "REPLIED",
    resolution: string,
  ) => {
    decideAppeal(appealId, status, resolution, reviewerId);
    setResult({
      kind: "ok",
      text:
        status === "REPLIED"
          ? "回复已发送给申诉人"
          : `已记录处理结论：${STATUS_TEXT[status]}`,
    });
  };

  return (
    <div className="mt-6 border-t border-line pt-5">
      {result && (
        <div className="mb-4 border border-forest/35 bg-forest/8 px-3.5 py-2.5 font-sans text-[12.5px] text-forest">
          {result.text}
        </div>
      )}
      {done && !result && (
        <div className="mb-4 border border-forest/35 bg-forest/8 px-3.5 py-2.5 font-sans text-[12.5px] text-forest">
          已处理：{STATUS_TEXT[done.status] ?? done.status} · {done.reviewedAt} · {done.reviewerId}
        </div>
      )}

      {/* 管理员直接写一句话回复 */}
      <div className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
        回复申诉人
      </div>
      <textarea
        value={reply}
        onChange={(e) => setReply(e.target.value)}
        rows={3}
        placeholder="写一句话回复申诉人，例如：经核实本次交接记录完整，维持原判定。"
        className="mt-3 w-full border border-ink/20 bg-paper px-3 py-2.5 font-sans text-[13px] leading-relaxed outline-none transition-colors placeholder:text-ink-3/40 focus:border-brick"
      />

      <div className="mt-3 flex flex-wrap gap-3">
        <RelayButton
          variant="solid"
          className="px-5 py-2.5 text-[13px]"
          onClick={() => {
            if (!reply.trim()) {
              setResult({ kind: "err", text: "请先写下回复内容" });
              return;
            }
            apply("REPLIED", reply.trim());
            setReply("");
          }}
        >
          发送回复
        </RelayButton>
        <RelayButton
          variant="outline"
          className="px-5 py-2.5 text-[13px]"
          onClick={() =>
            apply("APPROVED", "申诉成立：恢复被扣信誉分。")
          }
        >
          批准并恢复信誉分
        </RelayButton>
        <RelayButton
          variant="ghost"
          className="px-5 py-2.5 text-[13px]"
          onClick={() => apply("REJECTED", "申诉不成立：维持原判定，申诉结束。")}
        >
          驳回申诉
        </RelayButton>
      </div>
    </div>
  );
}

/* ---------- 小部件 ---------- */

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 border-b border-line/60 pb-1.5">
      <dt className="min-w-0 break-all text-[10.5px] text-ink-3 sm:text-[11.5px]">{k}</dt>
      <dd className="max-w-full break-all text-right text-ink sm:truncate">{v}</dd>
    </div>
  );
}
