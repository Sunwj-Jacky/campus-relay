import { Suspense } from "react";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { AppealDesk } from "@/components/AppealDesk";

export const metadata = {
  title: "申诉与账本 · 校园接力 Campus Relay",
  description: "查看申诉记录、账本流水与处理结论，对应 Appeal / AppealCredit / CurrencyLedger 表。",
};

/**
 * 申诉与账本 —— 桌面端独立页面。
 * 订单详情页的「申诉 / 账本」按钮指向本页（#appeal 锚点）。
 */
export default function AppealPage() {
  return (
    <main className="min-h-svh bg-paper pt-16">
      <Nav />
      <Suspense fallback={<div className="min-h-svh bg-paper pt-16" />}>
        <AppealDesk />
      </Suspense>
      <Footer />
    </main>
  );
}
