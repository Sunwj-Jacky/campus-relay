"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { APPEALS, TRANSACTIONS, getStudent } from "@/lib/campus";
import { MSection } from "../shell";
import { IBack } from "../icons";

/* ============================================================
   手机端申诉 —— 复用同一份申诉数据与状态流转
   ============================================================ */

const FILTERS = [
  { key: "ALL", label: "全部" },
  { key: "PENDING", label: "待审" },
  { key: "APPROVED", label: "通过" },
  { key: "REJECTED", label: "驳回" },
  { key: "PENDING_COMPENSATION", label: "待补偿" },
] as const;

const STATUS_TONE: Record<string, string> = {
  PENDING: "m-tag-orange",
  APPROVED: "m-tag-green",
  REJECTED: "m-tag-red",
  PENDING_COMPENSATION: "m-tag-gray",
};

const STATUS_TEXT: Record<string, string> = {
  PENDING: "待审",
  APPROVED: "已通过",
  REJECTED: "已驳回",
  PENDING_COMPENSATION: "待补偿",
};

export default function MobileAppeal() {
  const router = useRouter();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("ALL");
  const [sel, setSel] = useState<number | null>(null);

  const list = filter === "ALL" ? APPEALS : APPEALS.filter((a) => a.status === filter);
  const current = APPEALS.find((a) => a.id === sel) ?? list[0];
  const txById = new Map(TRANSACTIONS.map((t) => [t.id, t]));

  return (
    <div className="m-shell">
      <header className="m-topbar !bg-white !text-[#252525] border-b border-[#eee]">
        <div className="m-topbar-in">
          <button type="button" onClick={() => router.back()} className="m-icon-btn" aria-label="返回">
            <IBack />
          </button>
          <div className="m-topbar-title">申诉与处理</div>
        </div>
      </header>

      <div className="m-chips">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            data-on={filter === f.key ? "1" : "0"}
            className="m-chip"
            onClick={() => setFilter(f.key)}
          >
            {f.label}
            <span className="ml-1 opacity-60">
              {f.key === "ALL"
                ? APPEALS.length
                : APPEALS.filter((a) => a.status === f.key).length}
            </span>
          </button>
        ))}
      </div>

      <div className="mx-auto max-w-[520px]">
        <MSection title="申诉记录" extra={`${list.length} 条`}>
          {list.length === 0 ? (
            <div className="m-empty !py-8">
              <div className="m-empty-sub">该状态下暂无申诉</div>
            </div>
          ) : (
            list.map((a) => {
              const who = getStudent(a.appellantId);
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSel(a.id)}
                  className={`m-row ${current?.id === a.id ? "!bg-[#fff5f4]" : ""}`}
                >
                  <span className="m-row-main">
                    <span className="m-row-title block truncate">
                      #{a.id} {a.reason}
                    </span>
                    <span className="m-row-sub block">
                      {who?.name ?? a.appellantId} · {a.createdAt}
                    </span>
                  </span>
                  <span className={`m-tag flex-shrink-0 ${STATUS_TONE[a.status]}`}>
                    {STATUS_TEXT[a.status] ?? a.status}
                  </span>
                </button>
              );
            })
          )}
        </MSection>

        {current && (
          <MSection title="申诉详情">
            <div className="px-4 py-3">
              <div className="text-[15px] font-semibold">{current.reason}</div>
              <div className="mt-3 space-y-2">
                <KV k="申诉人" v={current.appellantId} />
                <KV k="目标信誉流水" v={String(current.targetCreditId ?? "—")} />
                <KV k="目标交易" v={String(current.targetTransactionId ?? "—")} />
                <KV k="创建时间" v={current.createdAt} />
                <KV k="处理人" v={current.reviewerId || "—"} />
                <KV k="处理时间" v={current.reviewedAt || "—"} />
              </div>

              {current.evidence && (
                <div className="mt-4 border-t border-[#eee] pt-3">
                  <div className="text-[12.5px] font-medium text-[#555]">证据</div>
                  <div className="mt-1 text-[12.5px] leading-relaxed text-[#777]">
                    {current.evidence}
                  </div>
                </div>
              )}

              {current.targetTransactionId && txById.get(current.targetTransactionId) && (
                <div className="mt-4 border-t border-[#eee] pt-3">
                  <div className="text-[12.5px] font-medium text-[#555]">关联交易</div>
                  <div className="mt-1 text-[12.5px] text-[#777]">
                    #{current.targetTransactionId} · {txById.get(current.targetTransactionId)?.type} ·{" "}
                    {txById.get(current.targetTransactionId)?.desc}
                  </div>
                </div>
              )}

              {current.resolution && (
                <div className="mt-4 border-t border-[#eee] pt-3">
                  <div className="text-[12.5px] font-medium text-[#555]">处理结论</div>
                  <div className="mt-1 text-[12.5px] leading-relaxed text-[#777]">
                    {current.resolution}
                  </div>
                </div>
              )}
            </div>
          </MSection>
        )}

        <MSection title="说明">
          <div className="px-4 py-3 text-[12px] leading-relaxed text-[#777]">
            <p>· 申诉针对资金交易（Transaction）或信誉分流水（CreditLedger）发起。</p>
            <p>· 申诉成立的补偿同样通过账本记录（APPEAL_ADJUSTMENT）。</p>
            <p>· 管理员在核实后作出结论，结论与处理人会记录在申诉记录中。</p>
          </div>
        </MSection>

        <div className="px-4 py-5">
          <Link href="/mobile/mine" className="m-btn m-btn-ghost m-btn-block">
            返回我的
          </Link>
        </div>
      </div>
    </div>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="flex-shrink-0 text-[12.5px] text-[#999]">{k}</span>
      <span className="text-right text-[13px] text-[#444]">{v}</span>
    </div>
  );
}
