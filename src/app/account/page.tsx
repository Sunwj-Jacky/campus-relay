import { Account } from "@/components/Account";

export const metadata = {
  title: "我的账户 · 校园接力 Campus Relay",
  description: "累计接单报酬、信誉分与接单记录。",
};

/**
 * 我的账户 —— 显示当前登录者自己的账户。
 * 用户看收益 / 信誉 / 资料，管理员看管理台入口。
 */
export default function AccountPage() {
  return <Account />;
}
