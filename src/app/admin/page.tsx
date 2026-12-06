import { AdminConsole } from "@/components/AdminConsole";
import { ADMINS } from "@/lib/campus";

export const metadata = {
  title: "申诉管理台 · 校园接力 Campus Relay",
  description: "管理员处理信用分与资金申诉，对应 Appeal / AppealCredit 表。",
};

export default function AdminPage() {
  return <AdminConsole adminId={ADMINS[0]?.id ?? 1} />;
}
