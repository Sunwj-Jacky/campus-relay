"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/* ============================================================
   「当前时间」安全钩子
   ------------------------------------------------------------
   Next.js 的静态预渲染阶段不允许在 Client Component 的渲染过程里
   读取 `new Date()` / `Date.now()`（每次访问结果都会变）。

   这里统一走一个 hook：
   · 服务端渲染 与 客户端首次渲染 → 返回 null（尚未挂载）
   · 挂载之后 → 返回真实时间，之后每分钟刷新一次

   凡是判断「订单是否超时」的地方都改用这个时间，
   并且在时间为 null 时按「还没超时」处理，
   这样预渲染结果稳定、hydration 也不会不匹配。

   实现用 useSyncExternalStore：
   服务端快照返回 null、客户端快照返回真实时间，
   React 在 hydration 后自动切换，避免在 effect 里同步 setState。
   ============================================================ */

/* 全局共享的时钟 —— 多个组件同时使用也只会起一个定时器 */
let current = Date.now();
let timer: number | null = null;
const listeners = new Set<() => void>();

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  if (timer === null && typeof window !== "undefined") {
    timer = window.setInterval(() => {
      current = Date.now();
      listeners.forEach((l) => l());
    }, 60_000);
  }
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  };
}

/** 客户端快照：挂载后拿到真实时间戳（两次调用之间保持不变） */
function getSnapshot(): number {
  return current;
}

/** 服务端快照：预渲染阶段没有时间概念 */
function getServerSnapshot(): number {
  return 0;
}

export function useNow(): Date | null {
  const ts = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return ts === 0 ? null : new Date(ts);
}

/**
 * 高频时钟 —— 用于「到点自动解锁按钮」这类需要秒级生效的场景。
 *
 * 订单详情页的「确认取物」按钮在 14:00 必须立刻可点，
 * 靠每分钟刷新一次的全局时钟最多会晚 59 秒。
 * 这里用页面自己的定时器，默认每秒刷新一次。
 */
export function useNowTick(intervalMs = 1000): Date | null {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const t = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs]);

  return now;
}
