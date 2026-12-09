"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IHome,
  IMapPin,
  IOrderList,
  IUser,
  IBack,
  ICheck,
  IChevron,
} from "./icons";

/* ============================================================
   手机端外壳 —— 底部四 Tab（微信小程序式）
   发任务 / 接任务 / 订单 / 我的
   消息不再占底部一栏，从首页顶部铃铛与订单详情进入。
   ============================================================ */

export const TABS: readonly {
  key: string;
  label: string;
  href: string;
  icon: (p: { className?: string; size?: number }) => React.ReactElement;
}[] = [
  { key: "home", label: "发任务", href: "/mobile", icon: IHome },
  { key: "hall", label: "接任务", href: "/mobile/hall", icon: IMapPin },
  { key: "orders", label: "订单", href: "/mobile/orders", icon: IOrderList },
  { key: "mine", label: "我的", href: "/mobile/mine", icon: IUser },
];

/** 这些页面不显示底部 Tab（登录注册、订单详情等二级页） */
export function useHideTabBar(): boolean {
  const pathname = usePathname();
  return (
    pathname.startsWith("/mobile/login") ||
    pathname.startsWith("/mobile/register") ||
    pathname.startsWith("/mobile/order/") ||
    pathname.startsWith("/mobile/appeal") ||
    pathname.startsWith("/mobile/settings") ||
    pathname.startsWith("/mobile/publish") ||
    pathname.startsWith("/mobile/messages") ||
    pathname.startsWith("/mobile/rules")
  );
}

export function MobileTabBar() {
  const pathname = usePathname();

  const isActive = (href: string, key: string) => {
    if (key === "home") return pathname === "/mobile" || pathname === "/mobile/";
    /* 每个页面只允许点亮一个 Tab：
       /mobile/mine/published 与 /mobile/mine/accepted 属于「我的」下的子页，
       不能再让「订单」同时高亮（过去两个 Tab 会一起亮，颜色和页面对不上）。 */
    return pathname === href || pathname.startsWith(href + "/");
  };

  return (
    <nav className="m-tabbar" aria-label="主导航">
      <div className="m-tabbar-in">
        {TABS.map((t) => {
          const active = isActive(t.href, t.key);
          const Icon = t.icon;

          return (
            <Link
              key={t.key}
              href={t.href}
              className="m-tab"
              aria-current={active ? "page" : undefined}
            >
              <Icon size={24} />
              <span>{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/* ============================================================
   顶部栏 —— 白底（小程序次级页）
   ============================================================ */

export function MobileTopBar({
  title,
  tone = "light",
  right,
  back,
  onBack,
}: {
  title?: string;
  tone?: "light" | "red";
  right?: React.ReactNode;
  back?: boolean;
  onBack?: () => void;
}) {
  return (
    <header className={`m-topbar ${tone === "red" ? "!bg-[#ae112a] !text-white !border-0" : ""}`}>
      <div className="m-topbar-in">
        {back && (
          <button type="button" onClick={onBack} className="m-icon-btn" aria-label="返回">
            <IBack />
          </button>
        )}
        <div className="m-topbar-title">{title}</div>
        {right}
      </div>
    </header>
  );
}

/* ---------- 通用小组件 ---------- */

export function MSection({
  title,
  extra,
  action,
  children,
}: {
  title?: string;
  extra?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="m-section">
      {(title || extra || action) && (
        <div className="m-section-hd">
          <div className="flex min-w-0 items-baseline gap-2">
            {title && <h3>{title}</h3>}
            {extra && <span>{extra}</span>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function MRow({
  icon,
  title,
  sub,
  extra,
  onClick,
  href,
  arrow = true,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  sub?: React.ReactNode;
  extra?: React.ReactNode;
  onClick?: () => void;
  href?: string;
  arrow?: boolean;
}) {
  const inner = (
    <>
      {icon && <span className="m-row-icon">{icon}</span>}
      <span className="m-row-main">
        <span className="m-row-title block">{title}</span>
        {sub && <span className="m-row-sub block">{sub}</span>}
      </span>
      {extra && <span className="m-row-extra">{extra}</span>}
      {arrow && <IChevron size={16} className="flex-shrink-0 text-[#ccc]" />}
    </>
  );

  if (href) {
    return (
      <Link href={href} className="m-row">
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className="m-row">
      {inner}
    </button>
  );
}

export function MEmpty({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="m-empty">
      <div className="m-empty-title">{title}</div>
      {sub && <div className="m-empty-sub">{sub}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function MCheck({ on }: { on: boolean }) {
  return (
    <span
      className={`inline-flex h-[20px] w-[20px] flex-shrink-0 items-center justify-center rounded-full ${
        on ? "bg-[#269b68] text-white" : "bg-[#e8e8e8] text-transparent"
      }`}
    >
      <ICheck size={13} />
    </span>
  );
}
