"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { MSection } from "../../shell";
import { Header } from "../panels";
import { IMail, IHeadset } from "../../icons";

export default function MobileContact() {
  const router = useRouter();

  return (
    <div className="m-shell">
      <Header title="联系方式" onBack={() => router.back()} />
      <div className="mx-auto max-w-[520px]">
        <MSection title="项目负责人">
          <div className="px-4 py-4">
            <div className="text-[15px] font-semibold">Weijie Sun（孙炜杰）</div>
            <div className="mt-1.5 text-[12.5px] text-[#999]">
              中国人民大学中关村校区校园物品代领对接平台
            </div>
            <div className="mt-0.5 text-[12.5px] text-[#999]">数据库系统概论课程项目</div>
          </div>
        </MSection>

        <MSection title="联系方式">
          <div className="m-row !min-h-0">
            <span className="m-row-icon">
              <IMail size={17} />
            </span>
            <span className="m-row-main">
              <span className="m-row-title block">邮箱</span>
              <span className="m-row-sub block">sunweijie2024201578@ruc.edu.cn</span>
            </span>
          </div>
          <div className="m-row !min-h-0">
            <span className="m-row-icon">
              <IHeadset size={17} />
            </span>
            <span className="m-row-main">
              <span className="m-row-title block">反馈与咨询</span>
              <span className="m-row-sub block">通过上方邮箱联系，我们会复核后回复</span>
            </span>
          </div>
        </MSection>

        <MSection title="说明">
          <div className="px-4 py-3 text-[12px] leading-relaxed text-[#777]">
            <p>· 本项目为课程作品，平台不提供真实交易保障。</p>
            <p>· 报酬为模拟币，仅用于系统内的账本与信誉演示。</p>
            <p>· 地点数据版权归属 OpenStreetMap 贡献者，遵循 ODbL 协议公开许可。</p>
          </div>
        </MSection>

        <div className="px-4 py-5">
          <Link href="/mobile" className="m-btn m-btn-ghost m-btn-block">
            返回首页
          </Link>
        </div>
      </div>
    </div>
  );
}
