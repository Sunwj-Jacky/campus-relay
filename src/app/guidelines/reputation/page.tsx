import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { REPUTATION } from "@/lib/policy-content";

export const metadata: Metadata = {
  title: "信誉分说明 · 校园接力 Campus Relay",
  description:
    "信誉分说明：初始分数、加减分规则、等级划分与分数恢复机制。",
};

export default function ReputationPage() {
  return <PolicyPage doc={REPUTATION} />;
}
