import { Suspense } from "react";
import { OrderDetail } from "@/components/OrderDetail";
import { TASKS } from "@/lib/campus";
import { notFound } from "next/navigation";

/**
 * 委托数量较多，全量预渲染会让构建过慢；
 * 这里只预渲染最新的一批，其余走动态渲染。
 */
export function generateStaticParams() {
  return TASKS.slice(-60).map((t) => ({ id: String(t.id) }));
}

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  /* params 的读取必须在 <Suspense> 内部，
     否则 Next.js 会在预渲染阶段等待 URL 数据，破坏 instant 导航。 */
  return (
    <Suspense fallback={<div className="min-h-svh bg-paper pt-16" />}>
      <OrderPageInner params={params} />
    </Suspense>
  );
}

async function OrderPageInner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const task = TASKS.find((t) => String(t.id) === id);
  if (!task) notFound();
  return <OrderDetail task={task} />;
}
