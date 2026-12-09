import type { Metadata, Viewport } from "next";
import "./mobile.css";
import { MobileChrome } from "./chrome";

export const metadata: Metadata = {
  title: "校园接力 Campus Relay — 手机端",
  description:
    "中国人民大学中关村校区校园物品代领对接平台。发布委托、接单履约、信誉评价。",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#ae112a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function MobileLayout({ children }: { children: React.ReactNode }) {
  return <MobileChrome>{children}</MobileChrome>;
}
