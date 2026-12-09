"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { POLICY_DOCS, type PolicyBlock } from "@/lib/policy-content";
import { IBack } from "../icons";

/* ============================================================
   手机端规则说明 —— 复用桌面端同一份文案

   排版原则（对齐成熟小程序的规则中心）：
   · 段落为主，表格只用于对照数字
   · 编号用于流程，提示用于例外
   · 章节之间用细分隔线而不是卡片堆叠
   ============================================================ */

const TABS = [
  { key: "scoring", label: "计分标准" },
  { key: "appeals", label: "申诉流程" },
  { key: "reputation", label: "信誉分说明" },
  { key: "terms", label: "使用条款" },
  { key: "privacy", label: "隐私政策" },
] as const;

export default function MobileRules() {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("scoring");
  const doc = POLICY_DOCS[tab];

  return (
    <div className="m-shell">
      <header className="m-topbar !bg-white !text-[#242424] border-b border-[#eee]">
        <div className="m-topbar-in">
          <button type="button" onClick={() => router.back()} className="m-icon-btn" aria-label="返回">
            <IBack />
          </button>
          <div className="m-topbar-title">规则说明</div>
        </div>
      </header>

      {/* 文档切换：横向滚动的分段控件 */}
      <div className="sticky top-0 z-20 border-b border-[#eee] bg-white/95 backdrop-blur">
        <div className="flex gap-1 overflow-x-auto px-3 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              data-on={tab === t.key ? "1" : "0"}
              className="m-chip shrink-0"
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-[560px] bg-white pb-10">
        {/* 文档抬头 */}
        <div className="border-b border-[#f0f0f0] px-4 pb-4 pt-5">
          <h1 className="text-[19px] font-semibold leading-tight text-[#1a1a1a]">{doc.title}</h1>
          <p className="mt-2 text-[13px] leading-[1.85] text-[#777]">{doc.subtitle}</p>
          <div className="mt-3 font-mono-ui text-[10.5px] text-[#bbb]">
            更新日期：{doc.updated}
          </div>
        </div>

        {/* 章节 */}
        {doc.sections.map((s, si) => (
          <section
            key={s.id}
            className={`${si > 0 ? "border-t border-[#f0f0f0]" : ""} px-4 py-5`}
          >
            <h2 className="flex items-baseline gap-2 text-[15.5px] font-semibold text-[#1a1a1a]">
              <span className="font-mono-ui text-[11px] text-[#ae112a]">{s.num}</span>
              <span>{s.title}</span>
            </h2>

            <div className="mt-3 space-y-3">
              {s.blocks.map((b, i) => (
                <Block key={i} block={b} />
              ))}
            </div>
          </section>
        ))}

        <div className="px-4 pt-2">
          <Link href="/mobile" className="m-btn m-btn-ghost m-btn-block">
            返回首页
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   内容块渲染
   ============================================================ */

function Block({ block }: { block: PolicyBlock }) {
  /* 正文段落 */
  if (block.kind === "p") {
    return (
      <p className="text-[13.5px] leading-[1.95] text-[#555]">{block.text}</p>
    );
  }

  /* 小标题 */
  if (block.kind === "h") {
    return <h3 className="pt-1 text-[14px] font-semibold text-[#333]">{block.text}</h3>;
  }

  /* 提示（例外情况专用） */
  if (block.kind === "note") {
    return (
      <div className="border-l-2 border-[#ae112a] bg-[#faf6f7] px-3 py-2.5 text-[12.5px] leading-[1.85] text-[#666]">
        {block.text}
      </div>
    );
  }

  /* 分条列举 */
  if (block.kind === "list") {
    return (
      <ul className="space-y-1.5">
        {block.items.map((it, j) => (
          <li key={j} className="flex gap-2 text-[13.5px] leading-[1.9] text-[#555]">
            <span className="mt-[9px] h-[3px] w-[3px] flex-shrink-0 rounded-full bg-[#bbb]" />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    );
  }

  /* 编号步骤 */
  if (block.kind === "flow") {
    return (
      <ol className="space-y-2.5">
        {block.steps.map((st, j) => (
          <li key={j} className="flex gap-2.5 text-[13.5px] leading-[1.9] text-[#555]">
            <span className="flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-full bg-[#f9eaed] text-[10.5px] font-semibold text-[#ae112a]">
              {j + 1}
            </span>
            <span>{st}</span>
          </li>
        ))}
      </ol>
    );
  }

  /* 对照表格 */
  return (
    <div className="overflow-hidden rounded-[10px] border border-[#eee]">
      <table className="w-full border-collapse text-[12.5px]">
        <thead>
          <tr className="bg-[#fafafa]">
            {block.head.map((h, hi) => (
              <th
                key={hi}
                className="border-b border-[#eee] px-2.5 py-2 text-left font-medium text-[#777]"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, ri) => (
            <tr key={ri} className="border-b border-[#f4f4f4] last:border-0">
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  className={`px-2.5 py-2 align-top leading-[1.7] ${
                    ci === 0 ? "font-medium text-[#333]" : "text-[#666]"
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
