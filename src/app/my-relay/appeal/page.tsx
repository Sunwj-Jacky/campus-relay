import { Suspense } from "react";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { AppealDesk } from "@/components/AppealDesk";

export const metadata = {
  title: "申诉与记录 · 校园接力 Campus Relay",
  description: "查看申诉记录、处理结论与管理员回复。",
};

/**
 * 申诉与记录 —— 桌面端独立页面。
 * 订单详情页的「申诉 / 记录」按钮指向本页（#appeal 锚点）。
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
