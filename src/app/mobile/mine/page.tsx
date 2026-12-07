"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth";
import { MSection, MRow } from "../shell";
import {
  IWallet,
  IShieldCheck,
  IPackage,
  IDocument,
  IMail,
  IHeadset,
  IUser,
  IAdd,
} from "../icons";

/* ============================================================
   手机端「我的」
   未登录 → 点击头像区域进入登录/注册
   已登录 → 个人信息 + 功能入口分组
   ============================================================ */

export default function MobileMine() {
  const { user, logout } = useSession();

  if (!user) {
    return (
      <div className="mx-auto max-w-[520px]">
        {/* 未登录头部 */}
        <div className="m-hero pb-10">
          <div className="mx-auto max-w-[520px] px-4 pt-6">
            <div className="text-[17px] font-semibold text-white">我的</div>
          </div>
        </div>

        <div className="mx-auto -mt-6 max-w-[520px] px-3">
          <div className="m-card m-card-pad">
            <Link href="/mobile/login" className="flex items-center gap-3.5">
              <span className="flex h-[54px] w-[54px] flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#fff1ef] text-[#e5483f]">
                <IUser size={26} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-semibold">登录 / 注册</span>
                <span className="mt-1 block text-[12px] text-[#999]">
                  登录后查看委托、钱包与信誉分
                </span>
              </span>
              <span className="m-btn m-btn-red !min-h-[34px] !px-4 !text-[13px]">立即登录</span>
            </Link>
          </div>
        </div>

        <div className="mx-auto max-w-[520px]">
          <MSection title="功能入口">
            <MRow icon={<IAdd size={18} />} title="发布委托" sub="填写物品、地点与报酬" href="/mobile/publish" />
            <MRow icon={<IDocument size={18} />} title="委托大厅" sub="浏览校园里正在等帮忙的单子" href="/mobile/hall" />
            <MRow icon={<IHeadset size={18} />} title="联系客服" sub="项目邮箱与反馈入口" href="/mobile/mine/contact" />
          </MSection>

          <div className="px-4 py-4 text-center text-[11.5px] leading-relaxed text-[#bbb]">
            本项目为《数据库系统概论》课程作品
            <br />
            数据仅用于教学演示
          </div>
        </div>
      </div>
    );
  }

  /* ---------- 已登录 ---------- */

  return (
    <div className="mx-auto max-w-[520px]">
      <div className="m-hero pb-12">
        <div className="mx-auto max-w-[520px] px-4 pt-6">
          <div className="text-[17px] font-semibold text-white">我的</div>

          <div className="mt-5 flex items-center gap-3.5">
            <span className="flex h-[56px] w-[56px] flex-shrink-0 items-center justify-center rounded-full bg-white text-[19px] font-semibold text-[#e5483f]">
              {user.name.slice(0, 1)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[17px] font-semibold text-white">{user.name}</div>
              <div className="mt-1 text-[12px] text-white/70">
                {user.role === "admin" ? "管理员账号" : "学号"} · {user.id}
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="flex-shrink-0 rounded-full border border-white/40 px-3.5 py-1.5 text-[12.5px] text-white/90"
            >
              退出
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto -mt-8 max-w-[520px] px-3">
        <div className="m-card m-card-pad grid grid-cols-4 gap-y-4">
          <QuickAction icon={<IWallet size={22} />} label="钱包" href="/mobile/mine/wallet" />
          <QuickAction icon={<IShieldCheck size={22} />} label="信誉" href="/mobile/mine/credit" />
          <QuickAction icon={<IPackage size={22} />} label="我的委托" href="/mobile/mine/published" />
          <QuickAction icon={<IDocument size={18} />} label="我接的单" href="/mobile/mine/accepted" />
        </div>
      </div>

      <div className="mx-auto max-w-[520px]">
        <MSection title="订单与评价">
          <MRow icon={<IPackage size={18} />} title="我发布的委托" href="/mobile/mine/published" />
          <MRow icon={<IDocument size={18} />} title="我接的单" href="/mobile/mine/accepted" />
          <MRow icon={<IShieldCheck size={18} />} title="信誉与评价" href="/mobile/mine/credit" />
          <MRow icon={<IWallet size={18} />} title="钱包与账本" href="/mobile/mine/wallet" />
        </MSection>

        <MSection title="其他">
          <MRow icon={<IMail size={18} />} title="申诉与处理" href="/mobile/appeal" />
          <MRow icon={<IHeadset size={18} />} title="联系客服" href="/mobile/mine/contact" />
          <MRow icon={<IUser size={18} />} title="设置" href="/mobile/settings" />
        </MSection>

        {user.role === "admin" && (
          <MSection title="管理">
            <MRow
              icon={<IShieldCheck size={18} />}
              title="申诉管理台"
              sub="处理资金与信誉申诉"
              href="/mobile/appeal"
            />
          </MSection>
        )}

        <div className="px-4 py-4 text-center text-[11.5px] leading-relaxed text-[#bbb]">
          本项目为《数据库系统概论》课程作品
          <br />
          数据仅用于教学演示
        </div>
      </div>
    </div>
  );
}

function QuickAction({
  icon,
  label,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  href: string;
}) {
  return (
    <Link href={href} className="flex flex-col items-center gap-1.5">
      <span className="flex h-[42px] w-[42px] items-center justify-center rounded-[14px] bg-[#fff1ef] text-[#e5483f]">
        {icon}
      </span>
      <span className="text-[11.5px] text-[#252525]">{label}</span>
    </Link>
  );
}
