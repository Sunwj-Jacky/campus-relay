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
  /* 发布页自带底部操作栏（「确认发布」），再叠加底部 Tab 会把按钮压住看不见 */
  "/mobile/publish",
  /* 与小程序保持一致：消息与规则是二级页，不显示底部 Tab，
     避免出现「四个按钮都不高亮」的错位观感 */
  "/mobile/messages",
  "/mobile/rules",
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
