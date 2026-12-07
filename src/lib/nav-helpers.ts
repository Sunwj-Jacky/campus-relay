"use client";

/**
 * 导航辅助 —— 手机端二级页面的安全返回
 * ------------------------------------------------------------
 * 直接打开某个二级页面（例如在新标签页粘贴链接）时，
 * 浏览器历史里没有上一页，router.back() 会静默失败，
 * 用户就看到「点了返回没反应」。
 *
 * 这里统一处理：有上一页就回退，没有就跳到指定落地页。
 */

import { useRouter } from "next/navigation";

/**
 * 返回上一页；没有上一页时跳转到 fallback。
 */
export function useSafeBack(fallback: string) {
  const router = useRouter();

  return () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(fallback);
  };
}
