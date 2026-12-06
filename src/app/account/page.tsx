import { Account } from "@/components/Account";
import { DEMO_STUDENT_ID } from "@/lib/campus";

export const metadata = {
  title: "我的账户 · 校园接力 Campus Relay",
  description: "钱包余额、冻结金额与信誉分，全部来自 ruc_campus 数据库账本。",
};

export default function AccountPage() {
  return <Account studentId={DEMO_STUDENT_ID} />;
}
