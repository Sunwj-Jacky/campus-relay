"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth";

/* ============================================================
   管理员守卫
   ------------------------------------------------------------
   只有 role === "admin" 的登录用户才能看到并进入管理台。
   未登录 / 普通学生访问时，自动跳回账户页并给出提示。
   ============================================================ */

export function useIsAdmin(): boolean {
  const { user, ready } = useSession();
  return ready && user?.role === "admin";
}

/**
 * 管理台页面外壳。
 * 非管理员会看到「无权限」提示，并提供返回入口。
 */
export function AdminGuard({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const router = useRouter();

  /* 服务端渲染时拿不到 localStorage 里的会话（user 为 null），
     必须等客户端挂载、真实会话读出来之后再做判断，
     否则未登录的跳转会在水合阶段误触发。 */
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isAdmin = mounted && user?.role === "admin";
  const isGuest = mounted && !user;

  useEffect(() => {
    if (!mounted) return;
    if (!user) {
      router.replace("/account?next=/admin");
    }
  }, [mounted, user, router]);

  if (!mounted) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-paper">
        <span className="font-mono-ui text-[11px] uppercase tracking-[0.2em] text-ink-3">
          Loading…
        </span>
      </div>
    );
  }

  if (isGuest) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-paper px-6">
        <div className="max-w-[26rem] text-center">
          <h1 className="font-display text-[24px]">需要登录</h1>
          <p className="mt-3 font-sans text-[13px] leading-relaxed text-ink-3">
            管理台只对管理员开放，请先登录管理员账号。
          </p>
          <button
            type="button"
            onClick={() => router.push("/login?next=/admin")}
            className="mt-6 inline-flex min-h-[46px] items-center justify-center bg-ink px-6 py-3 font-sans text-[13px] text-paper"
          >
            去登录
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-paper px-6">
        <div className="max-w-[26rem] text-center">
          <h1 className="font-display text-[24px]">无访问权限</h1>
          <p className="mt-3 font-sans text-[13px] leading-relaxed text-ink-3">
            管理台只对管理员开放。你当前登录的是学生账号
            {user?.id ? `（${user.id}）` : ""}，没有处理申诉的权限。
            <br />
            如果你对处理结果有异议，可以在申诉页提交申诉，由管理员核实。
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/my-relay/appeal")}
              className="inline-flex min-h-[46px] items-center justify-center bg-brick px-6 py-3 font-sans text-[13px] text-paper"
            >
              去发起申诉
            </button>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="inline-flex min-h-[46px] items-center justify-center border border-ink/25 px-6 py-3 font-sans text-[13px] text-ink-3"
            >
              返回首页
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
