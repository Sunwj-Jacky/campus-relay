import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { DATA_SOURCES } from "@/lib/policy-content";

export const metadata: Metadata = {
  title: "数据来源 · 校园接力 Campus Relay",
  description:
    "校园地点数据的来源、采集方式、更新时间与使用说明。地点数据 © OpenStreetMap contributors（ODbL）。",
};

export default function DataSourcesPage() {
  return <PolicyPage doc={DATA_SOURCES} />;
}
