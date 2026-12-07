"use client";

/* ============================================================
   「加载更多」按钮 —— 手机端 / 桌面端共用
   ------------------------------------------------------------
   · shown / total  已加载条数 / 总条数
   · onMore          再加载一页
   · onAll           一次性全部加载出来
   ============================================================ */

export function LoadMore({
  shown,
  total,
  onMore,
  onAll,
  variant = "mobile",
}: {
  shown: number;
  total: number;
  onMore: () => void;
  onAll: () => void;
  variant?: "mobile" | "desktop";
}) {
  if (shown >= total) {
    return (
      <div
        className={
          variant === "mobile"
            ? "px-4 py-4 text-center text-[11.5px] text-[#bbb]"
            : "px-5 py-5 text-center font-mono-ui text-[10px] uppercase tracking-[0.18em] text-ink-3"
        }
      >
        {variant === "mobile"
          ? `已经到底了 · 共 ${total} 条`
          : `All ${total} records loaded`}
      </div>
    );
  }

  if (variant === "mobile") {
    return (
      <div className="px-4 py-4">
        <div className="mb-2.5 text-center text-[11.5px] text-[#aaa]">
          已显示 {shown} / {total} 条
        </div>
        <button type="button" onClick={onMore} className="m-btn m-btn-ghost m-btn-block">
          加载更多（还有 {total - shown} 条）
        </button>
        <button
          type="button"
          onClick={onAll}
          className="mt-2 w-full text-center text-[12px] text-[#999] underline underline-offset-2"
        >
          全部加载出来
        </button>
      </div>
    );
  }

  return (
    <div className="px-5 py-5">
      <div className="mb-3 text-center font-mono-ui text-[10px] uppercase tracking-[0.18em] text-ink-3">
        Showing {shown} / {total}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onMore}
          className="flex min-h-[44px] items-center justify-center border border-ink/30 px-6 py-3 font-sans text-[13px] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper"
        >
          加载更多（还有 {total - shown} 条）
        </button>
        <button
          type="button"
          onClick={onAll}
          className="font-sans text-[12.5px] text-ink-3 underline underline-offset-4 transition-colors hover:text-brick"
        >
          全部加载出来
        </button>
      </div>
    </div>
  );
}
