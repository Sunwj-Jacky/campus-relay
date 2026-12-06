import type { Metadata, Viewport } from "next";
import { Noto_Sans_SC, Noto_Serif_SC, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const sansSC = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
  variable: "--font-noto-sans-sc",
  display: "swap",
});

const serifSC = Noto_Serif_SC({
  subsets: ["latin"],
  weight: ["400", "600", "700", "900"],
  variable: "--font-noto-serif-sc",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "校园接力 Campus Relay — 人大中关村校区物品代领平台",
  description:
    "A little help, one campus away. 中国人民大学中关村校区校园物品代领对接平台：发布委托、自由抢单、模拟币结算与信誉评价。",
  keywords: ["校园接力", "Campus Relay", "人大", "中关村校区", "物品代领", "二手平台"],
};

export const viewport: Viewport = {
  themeColor: "#f0eee6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={`${sansSC.variable} ${serifSC.variable} ${plexMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
