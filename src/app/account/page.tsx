import { Account } from "@/components/Account";

export const metadata = {
  title: "我的账户 · 校园接力 Campus Relay",
  description: "钱包余额、冻结金额与信誉分，全部来自 ruc_campus 数据库账本。",
};

/**
 * 我的账户 —— 显示当前登录者自己的账户。
 * 学生看钱包 / 信誉 / 资料，管理员看管理台入口。
 */
export default function AccountPage() {
  return <Account />;
}
