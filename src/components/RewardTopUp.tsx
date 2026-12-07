"use client";

import { useState } from "react";
import { MAX_REWARD, MIN_REWARD, clampReward } from "@/lib/constants";
import { topUpReward, useLiveOps } from "@/lib/live-ops";

/* ============================================================
   追加报酬
   ------------------------------------------------------------
   规则：委托人对自己发布的委托，在「还没人接单」之前可以追加报酬，
        追加的金额从可用余额转入冻结金额（FREEZE）。
        已经被接单的委托金额已锁定，不能再追加。
   ============================================================ */

export function RewardTopUp({
  taskId,
  publisherId,
  currentReward,
  accepted = false,
  compact = false,
}: {
  taskId: number;
  publisherId: string;
  /** 委托当前的报酬金额 */
  currentReward: number;
  /** 是否已被接单（已被接单则金额锁定，不能追加） */
  accepted?: boolean;
  compact?: boolean;
}) {
  const { topUpOf, acceptanceOf } = useLiveOps();
  const [amount, setAmount] = useState(10);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const topUp = topUpOf(taskId);
  /* 本次演示中的接单，或数据库里已有的接单记录 */
  const isAccepted = accepted || !!acceptanceOf(taskId);
  const added = topUp?.total ?? 0;
  const total = currentReward + added;

  const onTopUp = () => {
    const v = clampReward(amount);
    const res = topUpReward(taskId, publisherId, v, isAccepted);
    if (res.ok) {
      setNotice({
        kind: "ok",
        text: `已追加 ¥${v}，当前报酬 ¥${res.topUp.total + currentReward}`,
      });
      setAmount(10);
    } else {
      setNotice({ kind: "err", text: res.error });
    }
  };

  if (isAccepted) {
    return (
      <div
        className={
          compact
            ? "rounded-[8px] bg-[#f6f6f6] px-3 py-2.5 text-[12px] text-[#999]"
            : "border border-line bg-paper-2/40 px-3.5 py-2.5 font-sans text-[12px] text-ink-3"
        }
      >
        该委托已被接单，报酬已锁定，无法再追加。
      </div>
    );
  }

  return (
    <div
      className={
        compact
          ? "rounded-[10px] border border-[#eee] bg-[#fafafa] p-3.5"
          : "border border-ink/15 bg-paper-2/40 p-4 sm:p-5"
      }
    >
      <div
        className={
          compact
            ? "text-[13.5px] font-medium text-[#252525]"
            : "font-display text-[15px]"
        }
      >
        追加报酬
      </div>
      <p
        className={
          compact
            ? "mt-1 text-[11.5px] leading-relaxed text-[#999]"
            : "mt-1.5 font-sans text-[12px] leading-relaxed text-ink-3"
        }
      >
        还没人接单时可以追加，追加的金额同样从可用余额转入冻结金额。
      </p>

      {added > 0 && (
        <div
          className={
            compact
              ? "mt-2.5 rounded-[8px] bg-[#eaf7f1] px-3 py-2 text-[12px] text-[#20a66a]"
              : "mt-3 border border-forest/35 bg-forest/8 px-3.5 py-2 font-sans text-[12.5px] text-forest"
          }
        >
          已追加 ¥{added}，当前报酬 ¥{total}
        </div>
      )}

      <div className={compact ? "mt-3 flex items-center gap-2" : "mt-4 flex items-center gap-3"}>
        <span
          className={
            compact
              ? "flex-shrink-0 text-[13px] text-[#999]"
              : "flex-shrink-0 font-sans text-[13px] text-ink-3"
          }
        >
          追加
        </span>
        <input
          type="number"
          inputMode="numeric"
          min={MIN_REWARD}
          max={MAX_REWARD}
          value={amount}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (Number.isFinite(n)) setAmount(clampReward(n));
          }}
          className={
            compact
              ? "min-w-0 flex-1 rounded-[8px] border border-[#eee] bg-white px-3 py-2 text-[13px] text-[#252525] outline-none focus:border-[#e5483f]"
              : "min-w-0 flex-1 border border-ink/20 bg-paper px-3 py-2 font-sans text-[13px] outline-none focus:border-brick"
          }
          aria-label="追加报酬金额"
        />
        <button
          type="button"
          onClick={onTopUp}
          className={
            compact
              ? "m-btn m-btn-red !min-h-[38px] !px-4 !text-[13px] flex-shrink-0"
              : "flex min-h-[44px] flex-shrink-0 items-center justify-center bg-brick px-5 font-sans text-[13px] text-paper"
          }
        >
          确认追加
        </button>
      </div>

      {notice && (
        <div
          className={
            compact
              ? `mt-2.5 rounded-[8px] px-3 py-2 text-[12px] ${
                  notice.kind === "ok"
                    ? "bg-[#eaf7f1] text-[#20a66a]"
                    : "bg-[#fff1ef] text-[#e5483f]"
                }`
              : `mt-3 border px-3.5 py-2 font-sans text-[12.5px] ${
                  notice.kind === "ok"
                    ? "border-forest/35 bg-forest/8 text-forest"
                    : "border-brick/35 bg-brick/8 text-brick"
                }`
          }
        >
          {notice.text}
        </div>
      )}
    </div>
  );
}
