import { notFound } from "next/navigation";
import type { ReactNode } from "react";

/**
 * 开发辅助工具的服务端环境保护。
 *
 * m-preview / m-audit 只在 development 环境存在；
 * 生产构建下服务端直接返回 404，而不是靠隐藏菜单项绕过。
 */
export function DevOnly({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }
  return <>{children}</>;
}
