"use client";

import { useState } from "react";
import Link from "next/link";
import { Tag } from "./ui";
import { ContactModal } from "@/components/ContactModal";

/* ============================================================
   页尾 —— 平台 / 规则 / 关于 三栏
   · 平台：跳转真实页面
   · 规则：跳转独立规则页
   · 关于：关于页 + OpenStreetMap 外链 + 联系方式弹窗
   ============================================================ */

const PLATFORM_LINKS = [
  { label: "委托大厅", en: "Hall", href: "/hall" },
  { label: "发布委托", en: "Post", href: "/publish" },
  { label: "我的接力", en: "My Relay", href: "/my-relay" },
  { label: "校园地图", en: "Map", href: "/hall#map" },
  { label: "我的账户", en: "Account", href: "/account" },
];

const RULE_LINKS = [
  { label: "计分标准", en: "Scoring", href: "/guidelines/scoring" },
  { label: "申诉流程", en: "Appeals", href: "/guidelines/appeals" },
  { label: "信誉分说明", en: "Reputation", href: "/guidelines/reputation" },
  { label: "使用条款", en: "Terms", href: "/legal/terms" },
  { label: "隐私政策", en: "Privacy", href: "/legal/privacy" },
];

const ABOUT_LINKS = [
  { label: "项目介绍", en: "About", href: "/about" },
  { label: "数据来源", en: "Data Sources", href: "/about/data-sources" },
];

export function Footer() {
  const [contactOpen, setContactOpen] = useState(false);

  return (
    <footer className="border-t border-line bg-paper">
      <div className="mx-auto max-w-[1600px] px-5 py-10 sm:py-14 sm:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:gap-10 md:grid-cols-5">
          <div className="col-span-2">
            <div className="flex items-center gap-2.5">
              <svg width="26" height="26" viewBox="0 0 30 30">
                <circle cx="15" cy="15" r="13" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.4" />
                <circle cx="15" cy="15" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.65" />
                <circle cx="15" cy="15" r="2.4" fill="var(--color-brick)" />
              </svg>
              <span className="font-display text-[16px]">校园接力</span>
            </div>
            <p className="mt-4 max-w-[24rem] text-[12.5px] leading-[1.9] text-ink-3">
              面向中国人民大学校园用户的独立互助服务平台，提供物品代取、代买及其他互助委托的发布与接单对接服务。
            </p>
            <div className="mt-5 flex flex-wrap gap-1.5">
              <Tag>校园互助</Tag>
              <Tag tone="brick">代取 · 代买</Tag>
              <Tag tone="forest">线下诚信交接</Tag>
            </div>
          </div>

          {/* 平台 */}
          <FooterCol title="平台" en="Platform">
            {PLATFORM_LINKS.map((l) => (
              <FooterLink key={l.href} href={l.href} label={l.label} />
            ))}
          </FooterCol>

          {/* 规则 */}
          <FooterCol title="规则" en="Guidelines">
            {RULE_LINKS.map((l) => (
              <FooterLink key={l.href} href={l.href} label={l.label} />
            ))}
          </FooterCol>

          {/* 关于 */}
          <FooterCol title="关于" en="About">
            {ABOUT_LINKS.map((l) => (
              <FooterLink key={l.href} href={l.href} label={l.label} />
            ))}

            <li>
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className="underline-sweep block py-2.5 text-[13.5px] text-ink-2 hover:text-ink sm:py-0 sm:text-[13px]"
              >
                OpenStreetMap
                <span className="ml-1 font-mono-ui text-[9px] text-ink-3">↗</span>
              </a>
            </li>

            <li>
              <button
                onClick={() => setContactOpen(true)}
                className="underline-sweep block py-2.5 text-left text-[13.5px] text-ink-2 hover:text-ink sm:py-0 sm:text-[13px]"
              >
                联系方式
              </button>
            </li>
          </FooterCol>
        </div>

        <div className="mt-12 border-t border-line pt-6">
          <div className="font-mono-ui text-[10.5px] text-ink-3 sm:text-[10px]">
            © 2026 Campus Relay
          </div>
        </div>
      </div>

      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </footer>
  );
}

function FooterCol({
  title,
  en,
  children,
}: {
  title: string;
  en: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className="font-mono-ui text-[10.5px] uppercase tracking-[0.14em] text-ink-3 sm:text-[9.5px] sm:tracking-[0.24em]">
          {title}
        </span>
        <span className="font-mono-ui text-[8.5px] uppercase tracking-[0.18em] text-ink-3/55">
          {en}
        </span>
      </div>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ href, label }: { href: string; label: string }) {
  return (
    <li>
      <Link
        href={href}
        className="underline-sweep -mx-2 flex min-h-[40px] items-center px-2 py-2.5 text-[13.5px] text-ink-2 hover:text-ink sm:min-h-0 sm:py-0 sm:text-[13px]"
      >
        {label}
      </Link>
    </li>
  );
}
