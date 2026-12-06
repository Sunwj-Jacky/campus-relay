"use client";

import { useState } from "react";

/**
 * 移动端预览页（开发辅助工具）。
 *
 * 用 iframe 把目标页面放进 390px 宽的视口里 ——
 * 媒体查询在 iframe 内部会按 iframe 自身宽度计算，
 * 因此可以真实还原手机端的排版效果。
 */

const PAGES = [
  { label: "首页", href: "/" },
  { label: "委托大厅", href: "/hall" },
  { label: "发布委托", href: "/publish" },
  { label: "我的接力", href: "/my-relay" },
  { label: "登录", href: "/login" },
  { label: "注册", href: "/register" },
  { label: "我的账户", href: "/account" },
  { label: "管理台", href: "/admin" },
  { label: "订单详情", href: "/order/1" },
];

const WIDTHS = [
  { label: "iPhone SE 375", w: 375 },
  { label: "iPhone 14 390", w: 390 },
  { label: "iPhone Pro Max 430", w: 430 },
  { label: "iPad 768", w: 768 },
];

export default function PreviewClient() {
  const [page, setPage] = useState(PAGES[0]);
  const [w, setW] = useState(390);

  return (
    <main className="min-h-svh bg-paper-2 p-4">
      <div className="mx-auto max-w-[1100px]">
        <h1 className="font-display text-[22px]">移动端预览</h1>
        <p className="mt-1 text-[12px] text-ink-3">
          开发辅助工具 —— 以 {w}px 宽的 iframe 渲染，媒体查询按 iframe 宽度生效。
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {PAGES.map((p) => (
            <button
              key={p.href}
              onClick={() => setPage(p)}
              className={`border px-3 py-1.5 text-[12px] ${
                page.href === p.href ? "border-ink bg-ink text-paper" : "border-line"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {WIDTHS.map((x) => (
            <button
              key={x.w}
              onClick={() => setW(x.w)}
              className={`border px-3 py-1.5 font-mono-ui text-[11px] ${
                w === x.w ? "border-brick bg-brick text-paper" : "border-line"
              }`}
            >
              {x.label}
            </button>
          ))}
        </div>

        <div className="mt-5 flex justify-center">
          <iframe
            key={`${page.href}-${w}`}
            src={page.href}
            width={w}
            height={844}
            className="border border-ink/30 bg-paper shadow-lg"
            style={{ maxWidth: "100%" }}
          />
        </div>
      </div>
    </main>
  );
}
