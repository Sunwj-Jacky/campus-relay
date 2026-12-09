"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/lib/auth";
import { checkCloseAccount, closeAccount } from "@/lib/account-close";

/* ============================================================
   账号注销入口（桌面端）
   ------------------------------------------------------------
   依据 framework/user-privacy/miniprogram-intro.md：
   隐私指引需包含「用户权益」板块，并说明用户可通过
   「通知开发者删除」路径撤回，开发者承诺收到通知后删除信息。

   规则：
     · 有进行中的委托、未处理的申诉或联系方式申请时暂不能注销
     · 注销后立即清除本机保存的账号资料、联系方式与登录态
     · 已完成的历史委托与信誉记录按隐私指引的保存期限保留

   注意：注销状态依赖 localStorage，必须在挂载后计算，
        否则服务端渲染与客户端渲染的结果不一致（hydration mismatch）。
   ============================================================ */

export function AccountClosePanel({ className }: { className?: string }) {
  const { user, logout } = useSession();
  const [expanded, setExpanded] = useState(false);
  const [state, setState] = useState<ReturnType<typeof checkCloseAccount> | null>(null);

  const studentId = user?.role === "admin" ? user?.studentId ?? user?.id : user?.id;

  useEffect(() => {
    if (!studentId) {
      setState(null);
      return;
    }
    setState(checkCloseAccount(studentId));
  }, [studentId, expanded]);

  if (!user) return null;

  const canClose = state ? state.canClose : true;

  const doClose = () => {
    const res = closeAccount(studentId);
    if (!res.ok) {
      window.alert(res.error ?? "注销失败");
      return;
    }
    logout();
    setExpanded(false);
    window.location.href = "/account";
  };

  return (
    <div className={`border border-line bg-paper p-4 sm:p-6 ${className ?? ""}`}>
      <h2 className="font-display text-xl">账号注销</h2>

      {!expanded ? (
        <>
          <p className="mt-3 font-sans text-[13px] leading-relaxed text-ink-3">
            注销后将立即清除本机保存的账号资料、联系方式与登录态，
            评价内容、联系方式申请留言与申诉补充说明也会一并删除，且不可恢复。
          </p>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="mt-5 inline-flex min-h-[44px] items-center justify-center border border-ink/25 px-5 font-sans text-[13px] text-ink-3 transition-colors hover:border-brick hover:text-brick"
          >
            申请注销账号
          </button>
        </>
      ) : !canClose ? (
        <>
          <p className="mt-3 font-sans text-[13px] leading-relaxed text-ink-3">
            暂时无法注销，请先处理以下事项：
          </p>
          <ul className="mt-2 list-disc pl-5 font-sans text-[12.5px] leading-relaxed text-ink-3">
            {(state?.blockers ?? []).map((b, i) => (
              <li key={i}>{b.reason}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="mt-5 inline-flex min-h-[44px] items-center justify-center border border-ink/25 px-5 font-sans text-[13px] text-ink-3 transition-colors hover:border-ink hover:text-paper"
          >
            知道了
          </button>
        </>
      ) : (
        <>
          <p className="mt-3 font-sans text-[13px] leading-relaxed text-ink-3">
            确认注销？
          </p>
          <p className="mt-2 font-sans text-[12.5px] leading-relaxed text-ink-3">
            本机保存的账号资料、联系方式与登录态会被立即清除，
            评价内容、联系方式申请留言与申诉补充说明也会一并删除。
            已完成的历史委托与信誉记录将按隐私指引的保存期限保留，
            注销满 6 个月后由服务端删除或匿名化。
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="inline-flex min-h-[44px] items-center justify-center border border-ink/25 px-5 font-sans text-[13px] text-ink-3 transition-colors hover:border-ink hover:text-paper"
            >
              再想想
            </button>
            <button
              type="button"
              onClick={doClose}
              className="inline-flex min-h-[44px] items-center justify-center bg-brick px-6 font-sans text-[13px] text-paper transition-colors hover:bg-brick/85"
            >
              确认注销
            </button>
          </div>
        </>
      )}
    </div>
  );
}
