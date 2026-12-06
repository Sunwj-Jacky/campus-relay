"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { ContactModal } from "@/components/ContactModal";
import type { PolicyBlock, PolicyDoc } from "@/lib/policy-content";

/* ============================================================
   规则 / 关于 页 —— 编辑部刊物式排版
   · 左侧目录（点击平滑滚动）
   · 右侧正文，大号章节编号
   · 顶部最后更新时间，底部返回顶部
   ============================================================ */

export function PolicyPage({ doc }: { doc: PolicyDoc }) {
  const [active, setActive] = useState(doc.sections[0]?.id ?? "");
  const [contactOpen, setContactOpen] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  /* 目录高亮跟随滚动 */
  useEffect(() => {
    const onScroll = () => {
      const root = bodyRef.current;
      if (!root) return;
      const top = root.getBoundingClientRect().top + 120;
      let current = doc.sections[0]?.id ?? "";
      for (const s of doc.sections) {
        const el = root.querySelector<HTMLElement>(`#sec-${s.id}`);
        if (el && el.offsetTop <= top) current = s.id;
      }
      setActive(current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [doc.sections]);

  /* 目录平滑滚动 */
  const goTo = (id: string) => {
    const el = document.getElementById(`sec-${id}`);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 96;
    window.scrollTo({ top, behavior: "smooth" });
    setActive(id);
  };

  const backToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <main className="relative min-h-svh bg-paper">
      <Nav />

      {/* 页眉 */}
      <header className="border-b border-line pt-24 sm:pt-28">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
          <div className="font-mono-ui text-[9.5px] uppercase tracking-[0.24em] text-ink-3 sm:text-[10px] sm:tracking-[0.28em]">
            {doc.eyebrow}
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h1 className="font-display text-[30px] leading-tight tracking-tight sm:text-[42px] lg:text-[52px]">
              {doc.title}
            </h1>
            <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-brick">
              {doc.en}
            </span>
          </div>
          <p className="mt-5 max-w-[46rem] font-sans text-[13.5px] leading-[2] text-ink-2 sm:text-[15px] sm:leading-[2.1]">
            {doc.subtitle}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 pb-7 font-mono-ui text-[10px] text-ink-3 sm:pb-9">
            <span>最后更新：{doc.updated}</span>
            <span className="h-3 w-px bg-line" />
            <span>{doc.sections.length} 个章节</span>
          </div>
        </div>
      </header>

      {/* 主体 */}
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
        <div className="lg:grid lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-14 xl:gap-20">
          {/* 目录 */}
          <aside className="hidden lg:block">
            <nav className="sticky top-24 py-10">
              <div className="font-mono-ui text-[9.5px] uppercase tracking-[0.24em] text-ink-3">
                目录 / Index
              </div>
              <ul className="mt-5 space-y-0.5 border-l border-line">
                {doc.sections.map((s) => (
                  <li key={s.id}>
                    <button
                      onClick={() => goTo(s.id)}
                      className={`group flex w-full items-baseline gap-2.5 border-l-2 py-2 pl-3.5 text-left transition-colors ${
                        active === s.id
                          ? "-ml-px border-brick text-ink"
                          : "border-transparent text-ink-3 hover:text-ink-2"
                      }`}
                    >
                      <span className="font-mono-ui text-[9.5px] opacity-60">{s.num}</span>
                      <span className="font-sans text-[13px] leading-snug">{s.title}</span>
                    </button>
                  </li>
                ))}
              </ul>

              <button
                onClick={backToTop}
                className="mt-8 font-mono-ui text-[10px] uppercase tracking-[0.18em] text-ink-3 underline-sweep hover:text-brick"
              >
                ↑ 返回顶部
              </button>
            </nav>
          </aside>

          {/* 正文 */}
          <div ref={bodyRef} className="min-w-0 pb-16 pt-10 lg:pb-24 lg:pt-14">
            {doc.sections.map((s, si) => (
              <section
                key={s.id}
                id={`sec-${s.id}`}
                className={`${si > 0 ? "mt-14 border-t border-line pt-12 sm:mt-16 sm:pt-14" : ""}`}
              >
                <div className="flex items-baseline gap-4">
                  <span className="font-display text-[40px] leading-none text-brick/85 sm:text-[56px]">
                    {s.num}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-[21px] leading-tight sm:text-[26px]">
                      {s.title}
                    </h2>
                    <div className="mt-1 font-mono-ui text-[9.5px] uppercase tracking-[0.2em] text-ink-3">
                      {s.en}
                    </div>
                  </div>
                </div>

                <div className="mt-7 space-y-5">
                  {s.blocks.map((b, bi) => (
                    <Block key={bi} block={b} />
                  ))}
                </div>
              </section>
            ))}

            {/* 页脚反馈入口 */}
            <div className="mt-16 border border-line bg-paper-2/40 p-6 sm:mt-20 sm:p-8">
              <div className="font-mono-ui text-[9.5px] uppercase tracking-[0.24em] text-ink-3">
                Feedback
              </div>
              <h3 className="mt-3 font-display text-[19px] sm:text-[22px]">
                对本页内容有疑问或更正建议？
              </h3>
              <p className="mt-3 max-w-[38rem] font-sans text-[13px] leading-[2] text-ink-2">
                本页内容依据课程数据库的当前快照整理，随数据更新可能调整。请通过下方方式反馈，我们会复核后修订。
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={() => setContactOpen(true)}
                  className="inline-flex min-h-[44px] items-center bg-ink px-6 py-2.5 font-sans text-[13px] text-paper transition-colors hover:bg-forest-deep"
                >
                  联系方式
                </button>
                <Link
                  href="/"
                  className="inline-flex min-h-[44px] items-center border border-ink/30 px-6 py-2.5 font-sans text-[13px] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper"
                >
                  返回首页
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />

      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </main>
  );
}

/* ============================================================
   内容块渲染
   ============================================================ */

function Block({ block }: { block: PolicyBlock }) {
  if (block.kind === "p") {
    return <p className="font-sans text-[14px] leading-[2.15] text-ink-2 sm:text-[14.5px]">{block.text}</p>;
  }

  if (block.kind === "h") {
    return <h3 className="font-display text-[17px]">{block.text}</h3>;
  }

  if (block.kind === "note") {
    return (
      <div className="border-l-2 border-mustard bg-mustard/8 px-4 py-3 font-sans text-[12.5px] leading-[1.95] text-ink-2">
        {block.text}
      </div>
    );
  }

  if (block.kind === "list") {
    return (
      <ul className="space-y-2.5">
        {block.items.map((it, i) => (
          <li key={i} className="flex gap-3">
            <span className="mt-[9px] h-[4px] w-[4px] shrink-0 rounded-full bg-brick" />
            <span className="font-sans text-[13.5px] leading-[1.95] text-ink-2 sm:text-[14px]">{it}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (block.kind === "flow") {
    return (
      <ol className="space-y-0">
        {block.steps.map((st, i) => (
          <li key={i} className="flex gap-4 border-l border-line pb-4 pl-5 last:pb-0">
            <span className="relative -ml-[26px] mt-[3px] flex h-[21px] w-[21px] shrink-0 items-center justify-center rounded-full border border-line bg-paper font-mono-ui text-[9.5px] text-ink-3">
              {i + 1}
            </span>
            <span className="font-sans text-[13.5px] leading-[1.95] text-ink-2 sm:text-[14px]">{st}</span>
          </li>
        ))}
      </ol>
    );
  }

  /* table */
  return (
    <div className="-mx-5 overflow-x-auto px-5 no-scrollbar sm:mx-0 sm:px-0">
      <table className="w-full min-w-[460px] border-collapse text-left">
        <thead>
          <tr className="border-y border-line">
            {block.head.map((h, i) => (
              <th
                key={i}
                className={`py-2.5 pr-4 font-mono-ui text-[10px] uppercase tracking-[0.14em] text-ink-3 ${
                  i === 0 ? "" : ""
                }`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((r, ri) => (
            <tr key={ri} className="border-b border-line/60">
              {r.map((c, ci) => (
                <td
                  key={ci}
                  className={`py-3 pr-4 align-top font-sans text-[13px] leading-[1.8] ${
                    ci === 0 ? "font-medium text-ink" : "text-ink-2"
                  }`}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
