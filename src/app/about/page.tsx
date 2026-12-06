import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { ABOUT } from "@/lib/policy-content";

export const metadata: Metadata = {
  title: "项目介绍 · 校园接力 Campus Relay",
  description:
    "校园接力项目介绍：项目背景、目标、核心功能与服务对象。",
};

export default function AboutPage() {
  return <PolicyPage doc={ABOUT} />;
}
