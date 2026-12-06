import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TASKS } from "@/lib/campus";
import MobileOrderDetail from "./detail";

export function generateStaticParams() {
  return TASKS.slice(0, 40).map((t) => ({ id: String(t.id) }));
}

export default async function MobileOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const task = TASKS.find((t) => String(t.id) === id);
  if (!task) notFound();

  return (
    <Suspense fallback={<div className="m-shell min-h-[100svh] bg-[#f6f6f6]" />}>
      <MobileOrderDetail task={task} />
    </Suspense>
  );
}
