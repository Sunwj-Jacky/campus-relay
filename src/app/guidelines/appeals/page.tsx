import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { APPEALS } from "@/lib/policy-content";

export const metadata: Metadata = {
  title: "申诉流程 · 校园接力 Campus Relay",
  description:
    "申诉流程：可申诉范围、提交材料、管理员审核步骤与处理时限。",
};

export default function AppealsPage() {
  return <PolicyPage doc={APPEALS} />;
}
