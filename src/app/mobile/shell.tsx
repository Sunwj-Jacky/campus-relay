"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IHome, IMapPin, IAdd, IMessage, IUser, IBack, ICheck, IChevron } from "./icons";

/* ============================================================
   手机端外壳 —— 底部五 Tab
   首页 / 接单 / 发布(中间凸起) / 消息 / 我的
   ============================================================ */

export const TABS: readonly {
  key: string;
  label: string;
  href: string;
  icon: (p: { className?: string; size?: number }) => React.ReactElement;
  fab?: boolean;
}[] = [
  { key: "home", label: "首页", href: "/mobile", icon: IHome },
  { key: "hall", label: "接单", href: "/mobile/hall", icon: IMapPin },
  { key: "publish", label: "发布", href: "/mobile/publish", icon: IAdd, fab: true },
  { key: "messages", label: "消息", href: "/mobile/messages", icon: IMessage },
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
    pathname.startsWith("/mobile/settings")
  );
}

export function MobileTabBar() {
  const pathname = usePathname();

  const isActive = (href: string, key: string) => {
    if (key === "home") return pathname === "/mobile" || pathname === "/mobile/";
    return pathname === href || pathname.startsWith(href + "/");
  };

  return (
    <nav className="m-tabbar" aria-label="主导航">
      <div className="m-tabbar-in">
        {TABS.map((t) => {
          const active = isActive(t.href, t.key);
          const Icon = t.icon;

          if (t.fab) {
            return (
              <Link key={t.key} href={t.href} className="m-tab m-tab-fab" aria-label="发布委托">
                <span className="m-tab-fab-btn">
                  <Icon size={26} />
                </span>
                <span className="mt-[30px]">{t.label}</span>
              </Link>
            );
          }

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
   顶部栏 —— 白底或品牌红底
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
    <header className={`m-topbar ${tone === "light" ? "!bg-white !text-[#252525] border-b border-[#eee]" : ""}`}>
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
        on ? "bg-[#20a66a] text-white" : "bg-[#e8e8e8] text-transparent"
      }`}
    >
      <ICheck size={13} />
    </span>
  );
}
