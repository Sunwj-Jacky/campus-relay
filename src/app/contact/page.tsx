import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { CONTACT } from "@/lib/policy-content";

export const metadata: Metadata = {
  title: "联系方式 · 校园接力 Campus Relay",
  description:
    "校园接力项目负责人与反馈邮箱：Weijie Sun，sunweijie2024201578@ruc.edu.cn。",
};

export default function ContactPage() {
  return <PolicyPage doc={CONTACT} />;
}
