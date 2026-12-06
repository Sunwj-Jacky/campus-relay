"use client";

import { Tag } from "./ui";

export function Footer() {
  const cols = [
    { t: "平台", links: ["委托大厅", "发布委托", "我的接力", "校园地图"] },
    { t: "规则", links: ["计分标准", "申诉流程", "信誉分说明", "隐私政策"] },
    { t: "关于", links: ["项目介绍", "数据来源", "OpenStreetMap", "联系方式"] },
  ];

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
              中国人民大学中关村校区校园物品代领对接平台。数据库系统概论课程项目。
            </p>
            <div className="mt-5 flex flex-wrap gap-1.5">
              <Tag>数据库系统概论</Tag>
              <Tag tone="brick">3NF · BCNF</Tag>
              <Tag tone="forest">17 张关系表</Tag>
            </div>
          </div>

          {cols.map((c) => (
            <div key={c.t}>
              <div className="font-mono-ui text-[10.5px] uppercase tracking-[0.14em] sm:text-[9.5px] sm:tracking-[0.24em] text-ink-3">
                {c.t}
              </div>
              <ul className="mt-4 space-y-2.5">
                {c.links.map((l) => (
                  <li key={l}>
                    <a href="#" className="underline-sweep block py-2.5 text-[13.5px] text-ink-2 hover:text-ink sm:py-0 sm:text-[13px]">
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="font-mono-ui text-[10.5px] text-ink-3 sm:text-[10px]">
            © 2026 Campus Relay · 课程项目 · 数据仅用于教学演示
          </div>
          <div className="font-mono-ui text-[10.5px] text-ink-3 sm:text-[10px]">
            地点数据 ©{" "}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="underline-sweep text-forest"
            >
              OpenStreetMap contributors
            </a>{" "}
            (ODbL)
          </div>
        </div>
      </div>
    </footer>
  );
}
