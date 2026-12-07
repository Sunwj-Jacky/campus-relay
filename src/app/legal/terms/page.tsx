import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { TERMS } from "@/lib/policy-content";

export const metadata: Metadata = {
  title: "使用条款 · 校园接力 Campus Relay",
  description: "使用条款：平台性质、账户与身份、发布与接单约定、信誉分与申诉、数据与隐私。",
};

export default function TermsPage() {
  return <PolicyPage doc={TERMS} />;
}
