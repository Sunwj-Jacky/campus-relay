"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { POLICY_DOCS } from "@/lib/policy-content";
import { MSection } from "../shell";
import { IBack } from "../icons";

/* ============================================================
   手机端规则说明 —— 复用桌面端同一份文案
   ============================================================ */

const TABS = [
  { key: "scoring", label: "计分标准" },
  { key: "appeals", label: "申诉流程" },
  { key: "reputation", label: "信誉分说明" },
  { key: "terms", label: "使用条款" },
  { key: "privacy", label: "隐私政策" },
] as const;

export default function MobileRules() {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("scoring");
  const doc = POLICY_DOCS[tab];

  return (
    <div className="m-shell">
      <header className="m-topbar !bg-white !text-[#252525] border-b border-[#eee]">
        <div className="m-topbar-in">
          <button type="button" onClick={() => router.back()} className="m-icon-btn" aria-label="返回">
            <IBack />
          </button>
          <div className="m-topbar-title">规则说明</div>
        </div>
      </header>

      <div className="m-chips">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            data-on={tab === t.key ? "1" : "0"}
            className="m-chip"
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mx-auto max-w-[520px]">
        <div className="bg-white px-4 py-4">
          <h1 className="text-[18px] font-semibold">{doc.title}</h1>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#999]">{doc.subtitle}</p>
        </div>

        {doc.sections.map((s) => (
          <MSection key={s.id} title={s.title}>
            <div className="px-4 py-3">
              {s.blocks.map((b, i) => {
                if (b.kind === "p") {
                  return (
                    <p key={i} className="mb-2 text-[13px] leading-relaxed text-[#555] last:mb-0">
                      {b.text}
                    </p>
                  );
                }
                if (b.kind === "list") {
                  return (
                    <ul key={i} className="space-y-1.5">
                      {b.items.map((it, j) => (
                        <li key={j} className="flex gap-2 text-[13px] leading-relaxed text-[#555]">
                          <span className="mt-[7px] h-1 w-1 flex-shrink-0 rounded-full bg-[#e5483f]" />
                          <span>{it}</span>
                        </li>
                      ))}
                    </ul>
                  );
                }
                if (b.kind === "flow") {
                  return (
                    <ol key={i} className="space-y-2">
                      {b.steps.map((st, j) => (
                        <li key={j} className="flex gap-2.5 text-[13px] leading-relaxed text-[#555]">
                          <span className="flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-full bg-[#fff1ef] text-[10.5px] font-semibold text-[#e5483f]">
                            {j + 1}
                          </span>
                          <span>{st}</span>
                        </li>
                      ))}
                    </ol>
                  );
                }
                if (b.kind === "table") {
                  return (
                    <div key={i} className="-mx-4 overflow-x-auto">
                      <table className="w-full border-collapse text-[12.5px]">
                        <thead>
                          <tr className="bg-[#fafafa]">
                            {b.head.map((h) => (
                              <th
                                key={h}
                                className="border-b border-[#eee] px-3 py-2 text-left font-medium text-[#777]"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {b.rows.map((row, j) => (
                            <tr key={j} className="border-b border-[#f2f2f2] last:border-0">
                              {row.map((cell, k) => (
                                <td key={k} className="px-3 py-2 align-top text-[#555]">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                }
                return null;
              })}
            </div>
          </MSection>
        ))}

        <div className="px-4 py-5">
          <Link href="/mobile" className="m-btn m-btn-ghost m-btn-block">
            返回首页
          </Link>
        </div>
      </div>
    </div>
  );
}
