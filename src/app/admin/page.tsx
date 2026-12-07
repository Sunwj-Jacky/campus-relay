import { AdminGuard } from "@/components/AdminGuard";
import { AdminConsole } from "@/components/AdminConsole";
import { ADMINS } from "@/lib/campus";

export const metadata = {
  title: "申诉管理台 · 校园接力 Campus Relay",
  description: "管理员处理信用分与资金申诉，对应 Appeal / AppealCredit 表。",
};

/**
 * 申诉管理台 —— 仅管理员可访问。
 * 非管理员由 AdminGuard 拦截并给出提示。
 */
export default function AdminPage() {
  return (
    <AdminGuard>
      <AdminConsole adminId={ADMINS[0]?.id ?? 1} />
    </AdminGuard>
  );
}
