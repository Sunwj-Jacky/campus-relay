"use client";

/* ============================================================
   手机端图标 —— 24×24 线性图标，描边跟随 currentColor。
   与 public/icons/ 同源（项目原创图标包），
   但内联实现以便切换选中/未选中配色。
   ============================================================ */

type IconProps = { className?: string; size?: number };

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function IHome({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M3 10.8 12 3l9 7.8" />
      <path d="M5.5 9.2V21h13V9.2" />
      <path d="M9.5 21v-6.5h5V21" />
    </svg>
  );
}

export function IMapPin({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2.4" />
    </svg>
  );
}

export function IPackage({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="m12 2.8 8.3 4.5v9.4L12 21.2l-8.3-4.5V7.3L12 2.8Z" />
      <path d="m3.9 7.5 8.1 4.4 8.1-4.4M12 12v9" />
      <path d="m8 5 8.2 4.5" />
    </svg>
  );
}

export function IAdd({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v10M7 12h10" />
    </svg>
  );
}

export function IMessage({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M20.5 11.5a8.5 8.5 0 0 1-8.8 8.5 9.8 9.8 0 0 1-4-.9L3 20l1.1-4.1a8.2 8.2 0 0 1-1-4.4 8.5 8.5 0 0 1 8.5-8.1 8.7 8.7 0 0 1 8.9 8.1Z" />
      <path d="M7.5 11.5h.1m4.4 0h.1m4.4 0h.1" strokeWidth={2.6} />
    </svg>
  );
}

export function IUser({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}

export function IDocument({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M6 2.8h8l4 4V21H6V2.8Z" />
      <path d="M14 2.8v4h4M9 12h6M9 16h6" />
    </svg>
  );
}

export function IWallet({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M4 6.5h14a2 2 0 0 1 2 2V20H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12" />
      <path d="M3 7h15" />
      <path d="M15 12h5v4h-5a2 2 0 0 1 0-4Z" />
      <path d="M16.5 14h.1" strokeWidth={2.5} />
    </svg>
  );
}

export function IBook({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M3 5.5c3.2-1.6 6.2-1.2 9 1.1v14c-2.8-2.3-5.8-2.7-9-1.1v-14Z" />
      <path d="M21 5.5c-3.2-1.6-6.2-1.2-9 1.1v14c2.8-2.3 5.8-2.7 9-1.1v-14Z" />
      <path d="M12 7v13" />
    </svg>
  );
}

export function IMail({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

export function IBag({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M5 8h14l1 13H4L5 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </svg>
  );
}

export function IFragile({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M7 3h10l-1 7a4 4 0 0 1-8 0L7 3Z" />
      <path d="M12 14v5m-4 2h8m-4-2v2" />
    </svg>
  );
}

export function IClock({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}

export function IShieldCheck({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M12 2.8 20 6v5.4c0 5-3.2 8.2-8 9.8-4.8-1.6-8-4.8-8-9.8V6l8-3.2Z" />
      <path d="m8.2 11.8 2.4 2.4 5.2-5.3" />
    </svg>
  );
}

export function ICamera({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v11H3V8a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.5" />
      <path d="M16.5 9h.1" strokeWidth={2.6} />
    </svg>
  );
}

export function IHeadset({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M4 13v-2a8 8 0 0 1 16 0v2" />
      <rect x="3" y="12" width="4" height="7" rx="2" />
      <rect x="17" y="12" width="4" height="7" rx="2" />
      <path d="M17 20c-.8 1.2-2.2 1.8-4.5 1.8" />
    </svg>
  );
}

/* ---------- 辅助小图标 ---------- */

export function ISearch({ className, size = 16 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </svg>
  );
}

export function IBack({ className, size = 22 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
    >
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

export function IChevron({ className, size = 18 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
    >
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}

export function IClose({ className, size = 20 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function ICheck({ className, size = 18 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
    >
      <path d="m5 12.5 4.5 4.5L19 7" />
    </svg>
  );
}

export function ILocationDot({ className, size = 16 }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="5" fill="currentColor" />
    </svg>
  );
}

/* ---------- 小程序风格补充图标（与素材包同源：统一 1.8 描边） ---------- */

/** 订单列表 —— 底部 Tab「订单」 */
export function IOrderList({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <rect x="5" y="4" width="14" height="18" rx="2" />
      <path d="M9 4.5h6M9 10h6M9 14h6M9 18h3" />
    </svg>
  );
}

/** 铃铛 —— 消息入口 */
export function IBell({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" />
    </svg>
  );
}

/** 小票 —— 收益 / 报酬 */
export function IReceipt({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Z" />
      <path d="M8 8h8M8 12h8M8 16h4" />
    </svg>
  );
}

/** 筛选 */
export function IFilter({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z" />
    </svg>
  );
}

/** 上传 */
export function IUpload({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M12 16V4m0 0L7 9m5-5 5 5" />
      <path d="M4 16v4h16v-4" />
    </svg>
  );
}

/** 设置 */
export function ISettings({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19 13.5a7.5 7.5 0 0 0 0-3l1.7-1.3-1.8-3.1-2 .8a7.5 7.5 0 0 0-2.6-1.5L14 3h-4l-.3 2.4a7.5 7.5 0 0 0-2.6 1.5l-2-.8-1.8 3.1L5 10.5a7.5 7.5 0 0 0 0 3l-1.7 1.3 1.8 3.1 2-.8a7.5 7.5 0 0 0 2.6 1.5L10 21h4l.3-2.4a7.5 7.5 0 0 0 2.6-1.5l2 .8 1.8-3.1L19 13.5Z" />
    </svg>
  );
}

/** 购物袋 —— 代取 / 帮办入口 */
export function IShopBag({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M5 8h14l1 13H4L5 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </svg>
  );
}

/** 餐食 —— 外卖 / 食堂代取 */
export function IFood({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M6 3v8a2.5 2.5 0 0 0 5 0V3" />
      <path d="M8.5 11v10" />
      <path d="M17.5 3c-1.6 1.4-2.5 3.4-2.5 5.5 0 1.9.8 3.2 2.5 3.6V21" />
    </svg>
  );
}

/** 笔 —— 编辑 */
export function IEdit({ className, size = 24 }: IconProps) {
  return (
    <svg {...base} width={size} height={size} className={className} aria-hidden="true">
      <path d="M4 20h4l10-10-4-4L4 16v4Z" />
      <path d="m13.5 6.5 4 4" />
    </svg>
  );
}

/** 定位点（实心） */
export function IPinSolid({ className, size = 24 }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
      <path
        d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"
        fill="currentColor"
      />
    </svg>
  );
}
