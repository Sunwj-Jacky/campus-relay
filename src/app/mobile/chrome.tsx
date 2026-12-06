"use client";

import { usePathname } from "next/navigation";
import { MobileTabBar } from "./shell";

/**
 * 二级页面（登录注册、订单详情、申诉、设置）不显示底部 Tab。
 */
const HIDDEN_PREFIXES = [
  "/mobile/login",
  "/mobile/register",
  "/mobile/order/",
  "/mobile/appeal",
  "/mobile/settings",
];

export function MobileChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hide = HIDDEN_PREFIXES.some((p) => pathname.startsWith(p));

  return (
    <div className="m-app">
      <div className="m-shell">
        <div className={hide ? "" : "m-body"}>{children}</div>
        {!hide && <MobileTabBar />}
      </div>
    </div>
  );
}
