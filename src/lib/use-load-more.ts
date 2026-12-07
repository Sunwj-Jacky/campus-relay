"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

/* ============================================================
   分页加载 Hook —— 列表「加载更多」
   ------------------------------------------------------------
   默认每页 50 条：
     · loadMore()  再加载一页
     · loadAll()   一次性全部加载出来
     · visible     当前应该渲染的那一段
   切换筛选条件时（resetKey 变化）自动回到第一页。
   ============================================================ */

export const PAGE_SIZE = 50;

export interface PagedList<T> {
  /** 当前该渲染的切片 */
  visible: T[];
  /** 是否还有没加载出来的 */
  hasMore: boolean;
  /** 已加载条数 */
  shown: number;
  /** 总条数 */
  total: number;
  /** 再加载一页 */
  loadMore: () => void;
  /** 一次性加载全部 */
  loadAll: () => void;
  /** 回到第一页 */
  reset: () => void;
}

export function useLoadMore<T>(items: T[], resetKey = ""): PagedList<T> {
  const [limit, setLimit] = useState(PAGE_SIZE);

  /* 筛选条件变化时重置回第一页 */
  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [resetKey]);

  const loadMore = useCallback(() => {
    setLimit((n) => n + PAGE_SIZE);
  }, []);

  const loadAll = useCallback(() => {
    setLimit(Number.MAX_SAFE_INTEGER);
  }, []);

  const reset = useCallback(() => {
    setLimit(PAGE_SIZE);
  }, []);

  const visible = useMemo(() => items.slice(0, limit), [items, limit]);
  const shown = visible.length;
  const total = items.length;

  return {
    visible,
    hasMore: shown < total,
    shown,
    total,
    loadMore,
    loadAll,
    reset,
  };
}
