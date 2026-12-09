import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { SCORING } from "@/lib/policy-content";

export const metadata: Metadata = {
  title: "计分标准 · 校园接力 Campus Relay",
  description:
    "平台计分标准：履约时效判定、发布人评价计分、异常与特殊情况的责任归属与信誉分规则。",
};

export default function ScoringPage() {
  return <PolicyPage doc={SCORING} />;
}
