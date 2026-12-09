"use client";

import { useSyncExternalStore } from "react";

/* ============================================================
   「客户端已挂载」判定
   ------------------------------------------------------------
   服务端渲染时拿不到 localStorage 里的会话，
   必须在客户端挂载、真实数据读出来之后再做判断，
   否则会出现水合（hydration）不匹配。

   useSyncExternalStore 会在服务端返回 getServerSnapshot、
   在客户端返回 getSnapshot，正好符合这个需求，
   而且不需要在 effect 里同步 setState。
   ============================================================ */

const noopSubscribe = () => () => {};

export function useMounted(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
