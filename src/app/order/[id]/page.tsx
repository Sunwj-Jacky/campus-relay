import { Suspense } from "react";
import { OrderDetail } from "@/components/OrderDetail";
import { TASKS } from "@/lib/campus";
import { notFound } from "next/navigation";

/**
 * 真实数据有 2000 条 Task，全量预渲染会让构建过慢；
 * 这里只预渲染最新的一批，其余走动态渲染。
 */
export function generateStaticParams() {
  return TASKS.slice(0, 60).map((t) => ({ id: String(t.id) }));
}

export default async function OrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const task = TASKS.find((t) => String(t.id) === id);
  if (!task) notFound();
  return (
    <Suspense fallback={<div className="min-h-svh bg-paper pt-16" />}>
      <OrderDetail task={task} />
    </Suspense>
  );
}
