"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth";
import { authStats } from "@/lib/auth-service";
import { MSection, MRow } from "../shell";
import { Header } from "../mine/panels";
import { IUser, IHeadset, IShieldCheck } from "../icons";

export default function MobileSettings() {
  const router = useRouter();
  const { user, logout } = useSession();
  const stats = authStats();

  return (
    <div className="m-shell">
      <Header title="设置" onBack={() => router.back()} />
      <div className="mx-auto max-w-[520px]">
        <MSection title="账户">
          {user ? (
            <>
              <MRow icon={<IUser size={17} />} title={`${user.name}（${user.id}）`} arrow={false} />
              <div className="m-row">
                <span className="m-row-main">
                  <span className="m-row-title block">退出登录</span>
                  <span className="m-row-sub block">清除本机会话</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.push("/mobile/mine");
                  }}
                  className="m-tag m-tag-red flex-shrink-0"
                >
                  退出
                </button>
              </div>
            </>
          ) : (
            <MRow
              icon={<IUser size={17} />}
              title="登录 / 注册"
              sub="登录后查看委托、钱包与信誉分"
              href="/mobile/login"
            />
          )}
        </MSection>

        <MSection title="帮助与规则">
          <MRow icon={<IShieldCheck size={17} />} title="计分标准" href="/mobile/rules" />
          <MRow icon={<IHeadset size={17} />} title="联系客服" href="/mobile/mine/contact" />
        </MSection>

        <MSection title="关于">
          <div className="px-4 py-3 text-[12px] leading-relaxed text-[#777]">
            <p>校园接力 Campus Relay · 手机端 v1</p>
            <p className="mt-1 text-[#aaa]">
              平台注册学生 {stats.students} 名，管理员 {stats.admins} 名
              {stats.localRegistered > 0 ? `，本机注册 ${stats.localRegistered} 名` : ""}。
            </p>
            <p className="mt-1 text-[#aaa]">
              报酬为模拟币；密码经 PBKDF2-SHA256 加盐存储，与后端数据库格式一致。
            </p>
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
