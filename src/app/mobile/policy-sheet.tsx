"use client";

import { useEffect, useState } from "react";
import type { PolicyBlock, PolicyDoc } from "@/lib/policy-content";

/* ============================================================
   规则弹层 —— 手机端底部抽屉
   APP 常见做法：默认只显示要点，用户点「查看完整条款」才展开全文。
   · 底部抽屉，拖拽区把手，点击遮罩或关闭按钮退出
   · 打开时锁定 body 滚动
   · 全文按章节分段渲染
   ============================================================ */

export function MPolicySheet({
  open,
  onClose,
  doc,
  summary,
}: {
  open: boolean;
  onClose: () => void;
  doc: PolicyDoc;
  /** 折叠状态下显示的要点（未传则直接显示全文） */
  summary?: readonly string[];
}) {
  /* key 随 open 变化：每次打开都是全新的实例，自动回到折叠态 */
  if (!open) return null;
  return <SheetInner key={doc.title} doc={doc} summary={summary} onClose={onClose} />;
}

function SheetInner({
  doc,
  summary,
  onClose,
}: {
  doc: PolicyDoc;
  summary?: readonly string[];
  onClose: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[80] flex items-end">
      {/* 遮罩 */}
      <button
        type="button"
        aria-label="关闭"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      {/* 抽屉 */}
      <div className="relative flex max-h-[86svh] w-full flex-col rounded-t-2xl bg-white shadow-[0_-8px_40px_rgba(0,0,0,0.18)]">
        {/* 把手 */}
        <div className="flex shrink-0 justify-center pt-2.5">
          <span className="h-1 w-9 rounded-full bg-[#e0e0e0]" />
        </div>

        {/* 标题栏 */}
        <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-3 pt-3">
          <div className="min-w-0">
            <div className="text-[15px] font-semibold text-[#242424]">{doc.title}</div>
            <div className="mt-0.5 text-[11px] text-[#aaa]">更新于 {doc.updated}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f2f2f2] text-[#888]"
          >
            <span className="relative block h-[11px] w-[11px]">
              <span className="absolute left-0 top-1/2 h-px w-full rotate-45 bg-current" />
              <span className="absolute left-0 top-1/2 h-px w-full -rotate-45 bg-current" />
            </span>
          </button>
        </div>

        {/* 内容 */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
          {expanded ? (
            <div className="space-y-6">
              <p className="text-[12.5px] leading-[1.9] text-[#888]">{doc.subtitle}</p>
              {doc.sections.map((s) => (
                <section key={s.id}>
                  <h3 className="text-[14px] font-semibold text-[#242424]">
                    {s.num} {s.title}
                  </h3>
                  <div className="mt-2 space-y-2">
                    {s.blocks.map((b, i) => (
                      <MBlock key={i} block={b} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            /* 折叠态：只显示要点 */
            <ul className="space-y-2.5">
              {(summary ?? []).map((t, i) => (
                <li key={i} className="flex gap-2.5 text-[13px] leading-[1.85] text-[#555]">
                  <span className="mt-[7px] h-1 w-1 flex-shrink-0 rounded-full bg-[#ae112a]" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 底部操作 */}
        <div className="shrink-0 border-t border-[#f0f0f0] bg-white px-5 pb-[calc(16px+env(safe-area-inset-bottom,0px))] pt-3">
          {expanded ? (
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="m-btn m-btn-ghost m-btn-block"
            >
              收起，仅看要点
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="m-btn m-btn-red m-btn-block"
            >
              查看完整条款
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- 内容块 ---------- */

function MBlock({ block }: { block: PolicyBlock }) {
  if (block.kind === "p") {
    return <p className="text-[13px] leading-[1.9] text-[#555]">{block.text}</p>;
  }

  if (block.kind === "h") {
    return <h4 className="text-[13.5px] font-medium text-[#333]">{block.text}</h4>;
  }

  if (block.kind === "note") {
    return (
      <p className="rounded-lg bg-[#fff8f6] px-3 py-2.5 text-[12.5px] leading-[1.8] text-[#a06055]">
        {block.text}
      </p>
    );
  }

  if (block.kind === "list") {
    return (
      <ul className="space-y-1.5">
        {block.items.map((it, i) => (
          <li key={i} className="flex gap-2 text-[13px] leading-[1.85] text-[#555]">
            <span className="mt-[7px] h-1 w-1 flex-shrink-0 rounded-full bg-[#d0d0d0]" />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (block.kind === "flow") {
    return (
      <ol className="space-y-1.5">
        {block.steps.map((st, i) => (
          <li key={i} className="flex gap-2.5 text-[13px] leading-[1.85] text-[#555]">
            <span className="flex h-[17px] w-[17px] flex-shrink-0 items-center justify-center rounded-full bg-[#f9eaed] text-[10px] font-semibold text-[#ae112a]">
              {i + 1}
            </span>
            <span>{st}</span>
          </li>
        ))}
      </ol>
    );
  }

  /* table */
  return (
    <div className="-mx-5 overflow-x-auto px-5">
      <table className="w-full border-collapse text-[12.5px]">
        <thead>
          <tr className="bg-[#fafafa]">
            {block.head.map((h) => (
              <th
                key={h}
                className="border-b border-[#eee] px-3 py-2 text-left font-medium text-[#777]"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, j) => (
            <tr key={j} className="border-b border-[#f2f2f2] last:border-0">
              {row.map((cell, k) => (
                <td key={k} className="px-3 py-2 align-top text-[#555]">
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
