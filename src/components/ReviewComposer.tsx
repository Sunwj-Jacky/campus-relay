"use client";

/**
 * 评价组件
 * ------------------------------------------------------------
 * 平台规则：只有发布人可以对接单人评价，每一单只有一次评价机会。
 * 评价档位直接联动接单人的信誉分：
 *   满意 +1 · 一般 0 · 不满意 −3
 *
 * 手机端与网页端共用，只换配色（variant）。
 */

import { useState } from "react";
import { submitReview } from "@/lib/live-ops";
import {
  RATING_TEXT,
  RATING_CREDIT_TEXT,
  type Rating,
  type RelayTask,
} from "@/lib/campus";

/** 三档评价 */
const RATINGS: Rating[] = ["GOOD", "NEUTRAL", "BAD"];

export interface ReviewComposerProps {
  task: RelayTask;
  /** 发布人主码 */
  publisherId: string;
  /** 当前登录用户主码 —— 只有发布人才显示评价入口 */
  myId: string | null;
  /** 接单人主码 */
  acceptorId: string;
  /** 是否已评价 */
  reviewed: boolean;
  /** 已有的评价内容（只读展示） */
  existing?: { rating: Rating; content: string; createdAt: string } | null;
  /** 桌面端样式 */
  variant?: "desktop" | "mobile";
}

export function ReviewComposer({
  task,
  publisherId,
  myId,
  acceptorId,
  reviewed,
  existing,
  variant = "desktop",
}: ReviewComposerProps) {
  const [rating, setRating] = useState<Rating>("GOOD");
  const [content, setContent] = useState("");
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [open, setOpen] = useState(false);

  const isPublisher = !!myId && myId === publisherId;

  /* ---------- 已评价：只读展示 ---------- */
  if (reviewed && existing) {
    const tone =
      existing.rating === "GOOD"
        ? "text-[#269b68]"
        : existing.rating === "NEUTRAL"
          ? "text-[#b7791f]"
          : "text-[#ae112a]";
    return (
      <div
        className={
          variant === "mobile"
            ? "rounded-[10px] border border-[#f0f0f0] bg-white px-3.5 py-3"
            : "border border-line px-4 py-3.5"
        }
      >
        <div className="flex items-center gap-2">
          <span
            className={
              variant === "mobile"
                ? "text-[11px] text-[#999]"
                : "font-mono-ui text-[9.5px] uppercase tracking-[0.18em] text-ink-3"
            }
          >
            {variant === "mobile" ? "发布人评价" : "Publisher review"}
          </span>
          <span className={`text-[13px] font-medium ${tone}`}>
            {RATING_TEXT[existing.rating]}
          </span>
          <span className={`text-[11.5px] ${variant === "mobile" ? "text-[#aaa]" : "text-ink-3"}`}>
            信誉分 {RATING_CREDIT_TEXT[existing.rating]}
          </span>
        </div>
        {existing.content && (
          <div
            className={
              variant === "mobile"
                ? "mt-1.5 text-[12.5px] leading-relaxed text-[#555]"
                : "mt-1.5 font-sans text-[13px] leading-relaxed text-ink-2"
            }
          >
            {existing.content}
          </div>
        )}
        <div
          className={
            variant === "mobile" ? "mt-1 text-[11px] text-[#bbb]" : "mt-1 font-mono-ui text-[9.5px] text-ink-3"
          }
        >
          {existing.createdAt}
        </div>
      </div>
    );
  }

  /* ---------- 不是发布人：不显示评价入口 ---------- */
  if (!isPublisher) {
    return null;
  }

  const btn =
    variant === "mobile"
      ? "m-btn m-btn-red-soft m-btn-block"
      : "flex min-h-[44px] w-full items-center justify-center border border-forest/40 bg-forest/8 px-4 py-2.5 text-center font-sans text-[13px] text-forest transition-colors hover:bg-forest hover:text-paper";

  const submit = () => {
    const res = submitReview({ taskId: task.id, reviewerId: publisherId, rating, content });
    if (!res.ok) {
      setNotice({ kind: "err", text: res.error });
      return;
    }
    setNotice({
      kind: "ok",
      text:
        res.creditDelta !== 0
          ? `评价已提交，接单人信誉分 ${res.creditDelta > 0 ? "+" : ""}${res.creditDelta}`
          : "评价已提交",
    });
    setOpen(false);
    /* 通知接单人 + 刷新页面数据 */
    window.dispatchEvent(new Event("campus-relay:ops"));
    window.location.reload();
  };

  if (!open) {
    return (
      <div>
        <button type="button" className={btn} onClick={() => setOpen(true)}>
          给接单人一笔评价
        </button>
        {notice && (
          <div
            className={
              variant === "mobile"
                ? `mt-2 rounded-[8px] px-3 py-2 text-[12px] ${notice.kind === "ok" ? "bg-[#eaf7f1] text-[#269b68]" : "bg-[#f9eaed] text-[#ae112a]"}`
                : `mt-2 px-3 py-2 font-sans text-[12.5px] ${notice.kind === "ok" ? "bg-forest/10 text-forest" : "bg-brick/10 text-brick"}`
            }
          >
            {notice.text}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={
        variant === "mobile"
          ? "rounded-[10px] border border-[#f0f0f0] bg-white px-3.5 py-3"
          : "border border-line px-4 py-3.5"
      }
    >
      <div
        className={
          variant === "mobile"
            ? "text-[12px] font-medium text-[#242424]"
            : "font-display text-[14px] text-ink"
        }
      >
        给接单人的评价
      </div>
      <div
        className={
          variant === "mobile"
            ? "mt-1 text-[11px] leading-relaxed text-[#999]"
            : "mt-1 font-sans text-[11.5px] leading-relaxed text-ink-3"
        }
      >
        只有发布人可以评价接单人。评价会直接影响接单人的信誉分。
      </div>

      {/* 三档评价 */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        {RATINGS.map((r) => {
          const on = rating === r;
          const activeCls =
            variant === "mobile"
              ? on
                ? "border-[#ae112a] bg-[#ae112a] text-white"
                : "border-[#e8e8e8] bg-white text-[#666]"
              : on
                ? "border-brick bg-brick text-paper"
                : "border-ink/20 bg-paper text-ink-2 hover:border-brick hover:text-brick";
          return (
            <button
              key={r}
              type="button"
              onClick={() => setRating(r)}
              className={`flex flex-col items-center justify-center border px-2 py-2.5 transition-colors ${activeCls}`}
            >
              <span className="text-[13px] font-medium">{RATING_TEXT[r]}</span>
              <span className="mt-0.5 text-[10.5px] opacity-75">
                信誉分 {RATING_CREDIT_TEXT[r]}
              </span>
            </button>
          );
        })}
      </div>

      {/* 文字评价 */}
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={3}
        maxLength={200}
        placeholder="可以写一句对这次交接的评价（选填）"
        className={
          variant === "mobile"
            ? "mt-2.5 w-full resize-none rounded-[8px] border border-[#e8e8e8] bg-white px-3 py-2 text-[12.5px] leading-relaxed outline-none placeholder:text-[#ccc] focus:border-[#ae112a]"
            : "mt-2.5 w-full resize-none border border-ink/20 bg-paper px-3 py-2 font-sans text-[13px] leading-relaxed outline-none placeholder:text-ink-3/60 focus:border-forest"
        }
      />

      {notice && (
        <div
          className={
            variant === "mobile"
              ? `mt-2 rounded-[8px] px-3 py-2 text-[12px] ${notice.kind === "ok" ? "bg-[#eaf7f1] text-[#269b68]" : "bg-[#f9eaed] text-[#ae112a]"}`
              : `mt-2 px-3 py-2 font-sans text-[12.5px] ${notice.kind === "ok" ? "bg-forest/10 text-forest" : "bg-brick/10 text-brick"}`
          }
        >
          {notice.text}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className={
            variant === "mobile"
              ? "m-btn m-btn-ghost flex-1"
              : "flex min-h-[42px] flex-1 items-center justify-center border border-ink/20 px-4 py-2 font-sans text-[13px] text-ink-3 transition-colors hover:border-ink/50"
          }
        >
          取消
        </button>
        <button
          type="button"
          onClick={submit}
          className={
            variant === "mobile"
              ? "m-btn m-btn-red flex-1"
              : "flex min-h-[42px] flex-1 items-center justify-center bg-brick px-4 py-2 font-sans text-[13px] text-paper transition-colors hover:bg-brick-deep"
          }
        >
          提交评价
        </button>
      </div>
    </div>
  );
}
