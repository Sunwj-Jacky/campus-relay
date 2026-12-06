"use client";

import { useEffect, type ReactNode } from "react";
import { motion, AnimatePresence } from "motion/react";

/* ============================================================
   居中弹窗 —— 联系方式、数据来源补充说明等
   · 支持 ESC 关闭
   · 支持点击遮罩关闭
   · 打开时锁定 body 滚动
   · 手机端贴近屏幕边缘，桌面端居中
   ============================================================ */

export function Modal({
  open,
  onClose,
  eyebrow,
  en,
  title,
  children,
  width = "max-w-[560px]",
}: {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  en?: string;
  title: string;
  children: ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-6">
          {/* 遮罩 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            onClick={onClose}
            className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
          />

          {/* 面板 */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className={`relative max-h-[88svh] w-full overflow-y-auto border border-ink/20 bg-paper shadow-[0_36px_90px_-32px_rgba(32,44,42,0.65)] sm:max-h-[82svh] ${width}`}
          >
            {/* 顶部压边色条 */}
            <div className="color-rule h-[3px] w-full" />

            <div className="px-5 py-6 sm:px-8 sm:py-8">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  {eyebrow && (
                    <div className="font-mono-ui text-[9.5px] uppercase tracking-[0.24em] text-ink-3">
                      {eyebrow}
                    </div>
                  )}
                  {en && (
                    <div className="mt-1 font-mono-ui text-[10px] uppercase tracking-[0.18em] text-brick">
                      {en}
                    </div>
                  )}
                  <h2 className="mt-2 font-display text-[22px] leading-tight sm:text-[26px]">
                    {title}
                  </h2>
                </div>

                <button
                  onClick={onClose}
                  aria-label="关闭"
                  className="-mr-1 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center border border-line text-ink-3 transition-colors hover:border-ink hover:text-ink"
                >
                  <span className="relative block h-[13px] w-[13px]">
                    <span className="absolute left-0 top-1/2 h-px w-full rotate-45 bg-current" />
                    <span className="absolute left-0 top-1/2 h-px w-full -rotate-45 bg-current" />
                  </span>
                </button>
              </div>

              <div className="mt-6 font-sans text-[13.5px] leading-[2] text-ink-2">
                {children}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
