import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { PRIVACY } from "@/lib/policy-content";

export const metadata: Metadata = {
  title: "隐私政策 · 校园接力 Campus Relay",
  description:
    "隐私政策：信息收集、使用目的、存储方式、第三方服务与用户权利。",
};

export default function PrivacyPage() {
  return <PolicyPage doc={PRIVACY} />;
}
