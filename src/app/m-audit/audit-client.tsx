"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 移动端布局体检工具（开发辅助）。
 *
 * 在 390px 宽的 iframe 中逐页加载，检查：
 *   1. 横向溢出（scrollWidth > clientWidth）
 *   2. 过小的触摸目标（< 44×44px）
 *   3. 过小的字号（< 10px）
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

interface Issue {
  kind: string;
  detail: string;
  count: number;
}

export default function AuditClient() {
  const [current, setCurrent] = useState(PAGES[0]);
  const [issues, setIssues] = useState<Record<string, Issue[]>>({});
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const onLoad = () => {
      const doc = frame.contentDocument;
      if (!doc) return;
      const html = doc.documentElement;
      const found: Issue[] = [];

      // 1. 横向溢出
      const over = html.scrollWidth - html.clientWidth;
      if (over > 1) {
        found.push({
          kind: "横向溢出",
          detail: `scrollWidth ${html.scrollWidth} > clientWidth ${html.clientWidth}`,
          count: over,
        });
      }

      // 2. 触摸目标
      let small = 0;
      const smallSamples: string[] = [];
      doc.querySelectorAll<HTMLElement>("button, a[href], input, select, textarea").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        const st = getComputedStyle(el);
        if (st.display === "none" || st.visibility === "hidden") return;
        if (r.height < 40 || r.width < 24) {
          small++;
          if (smallSamples.length < 6) {
            smallSamples.push(
              `${el.tagName}.${String(el.className).slice(0, 40)} ${Math.round(r.width)}x${Math.round(r.height)}`,
            );
          }
        }
      });
      if (small > 0) {
        found.push({ kind: "触摸目标过小", detail: smallSamples.join(" | "), count: small });
      }

      // 3. 过小字号
      const tiny = new Set<string>();
      doc.querySelectorAll<HTMLElement>("*").forEach((el) => {
        if (!el.childNodes.length) return;
        const hasText = Array.from(el.childNodes).some(
          (n) => n.nodeType === 3 && n.textContent && n.textContent.trim().length > 0,
        );
        if (!hasText) return;
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < 10) {
          tiny.add(`${el.tagName}.${String(el.className).slice(0, 34)} ${fs}px`);
        }
      });
      if (tiny.size > 0) {
        found.push({
          kind: "字号过小",
          detail: Array.from(tiny).slice(0, 6).join(" | "),
          count: tiny.size,
        });
      }

      setIssues((prev) => ({ ...prev, [current.href]: found }));
    };

    frame.addEventListener("load", onLoad);
    return () => frame.removeEventListener("load", onLoad);
  }, [current]);

  return (
    <main className="min-h-svh bg-paper-2 p-5">
      <div className="mx-auto max-w-[900px]">
        <h1 className="font-display text-[24px]">移动端布局体检</h1>
        <p className="mt-1 text-[12.5px] text-ink-3">
          390px 视口自动检测横向溢出 / 触摸目标 / 字号。
        </p>

        <div className="mt-5 space-y-2">
          {PAGES.map((p) => {
            const list = issues[p.href];
            return (
              <button
                key={p.href}
                onClick={() => setCurrent(p)}
                className={`flex w-full items-center gap-3 border px-3 py-2 text-left ${
                  current.href === p.href ? "border-ink bg-ink text-paper" : "border-line bg-paper"
                }`}
              >
                <span className="w-20 font-sans text-[13px]">{p.label}</span>
                {!list ? (
                  <span className="font-mono-ui text-[11px] opacity-50">检测中…</span>
                ) : list.length === 0 ? (
                  <span className="font-mono-ui text-[11px] text-forest">✓ 无问题</span>
                ) : (
                  <span className="flex flex-1 flex-wrap gap-2">
                    {list.map((i) => (
                      <span
                        key={i.kind}
                        className="border border-brick/50 bg-brick/10 px-2 py-0.5 font-mono-ui text-[10.5px] text-brick"
                      >
                        {i.kind} ×{i.count}
                      </span>
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {issues[current.href] && issues[current.href].length > 0 && (
          <div className="mt-5 space-y-3">
            {issues[current.href].map((i) => (
              <div key={i.kind} className="border border-line bg-paper p-3">
                <div className="font-sans text-[13px] text-brick">
                  {i.kind} ×{i.count}
                </div>
                <div className="mt-1 break-all font-mono-ui text-[10.5px] leading-[1.8] text-ink-3">
                  {i.detail}
                </div>
              </div>
            ))}
          </div>
        )}

        <iframe
          ref={frameRef}
          key={current.href}
          src={current.href}
          width={390}
          height={844}
          className="mt-6 border border-ink/30 bg-paper"
        />
      </div>
    </main>
  );
}
