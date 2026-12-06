"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ACCEPTANCES, getTask, getStudent, END_TYPE_LABEL } from "@/lib/campus";
import { useSession } from "@/lib/auth";
import { MSection, MEmpty } from "../shell";
import { IMessage, IHeadset, IPackage } from "../icons";

/* ============================================================
   手机端消息 —— 订单沟通 + 系统通知
   会话列表由已有的接单记录派生，不虚构消息。
   ============================================================ */

export default function MobileMessages() {
  const { user } = useSession();
  const [tab, setTab] = useState<"chat" | "notice">("chat");

  const chats = useMemo(() => {
    if (!user) return [];
    const mine = ACCEPTANCES.filter(
      (a) => a.acceptorId === user.id || getTask(a.taskId)?.publisherId === user.id,
    );
    return mine
      .map((a) => {
        const t = getTask(a.taskId);
        if (!t) return null;
        const other =
          a.acceptorId === user.id ? t.publisherId : a.acceptorId;
        const otherName = getStudent(other)?.name ?? other;
        return {
          id: a.id,
          taskId: t.id,
          title: t.title,
          peer: otherName,
          last: a.endedAt || a.pickedUpAt || a.acceptedAt,
          endType: a.endType,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => (b.last ?? "").localeCompare(a.last ?? ""));
  }, [user]);

  return (
    <>
      <div className="m-hero pb-4">
        <div className="mx-auto max-w-[520px] px-4 pt-4">
          <div className="text-[17px] font-semibold text-white">消息</div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setTab("chat")}
              className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-[12.5px] ${
                tab === "chat" ? "bg-white font-medium text-[#e5483f]" : "text-white/85"
              }`}
            >
              订单沟通
            </button>
            <button
              type="button"
              onClick={() => setTab("notice")}
              className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-[12.5px] ${
                tab === "notice" ? "bg-white font-medium text-[#e5483f]" : "text-white/85"
              }`}
            >
              系统通知
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[520px]">
        {tab === "chat" ? (
          !user ? (
            <MSection>
              <MEmpty
                title="登录后查看订单消息"
                sub="登录后可以看到与你相关的接单沟通与确认通知。"
                action={
                  <Link href="/mobile/login" className="m-btn m-btn-red">
                    去登录
                  </Link>
                }
              />
            </MSection>
          ) : chats.length === 0 ? (
            <MSection>
              <MEmpty
                title="暂无消息"
                sub="接单之后，双方的确认与凭证进度会显示在这里。"
                action={
                  <Link href="/mobile/hall" className="m-btn m-btn-red-soft">
                    去接单大厅
                  </Link>
                }
              />
            </MSection>
          ) : (
            <MSection>
              {chats.map((c) => (
                <Link key={c.id} href={`/mobile/order/${c.taskId}`} className="m-row">
                  <span className="m-row-icon">
                    <IMessage size={17} />
                  </span>
                  <span className="m-row-main">
                    <span className="m-row-title block truncate">{c.peer}</span>
                    <span className="m-row-sub block truncate">{c.title}</span>
                  </span>
                  <span className="flex flex-shrink-0 flex-col items-end gap-1">
                    <span className="text-[11px] text-[#bbb]">{c.last}</span>
                    {c.endType && (
                      <span className="m-tag m-tag-gray !px-1.5 !py-0">
                        {END_TYPE_LABEL[c.endType]}
                      </span>
                    )}
                  </span>
                </Link>
              ))}
            </MSection>
          )
        ) : (
          <MSection>
            <NoticeRow
              icon={<IPackage size={17} />}
              title="新委托提醒"
              sub="附近发布的新委托会通知附近符合区域的代理人。"
            />
            <NoticeRow
              icon={<IHeadset size={17} />}
              title="申诉处理通知"
              sub="你提交的申诉审核结果会在这里通知。"
            />
            <NoticeRow
              icon={<IMessage size={17} />}
              title="信誉分变动提醒"
              sub="接单完成、撤回或超时导致信誉分变化时会提醒你。"
            />
          </MSection>
        )}
      </div>

      <div className="h-4" />
    </>
  );
}

function NoticeRow({
  icon,
  title,
  sub,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
}) {
  return (
    <div className="m-row !min-h-0 !items-start">
      <span className="m-row-icon !mt-0.5">{icon}</span>
      <span className="m-row-main">
        <span className="m-row-title block">{title}</span>
        <span className="mt-1 block whitespace-normal text-[12px] leading-relaxed text-[#999]">
          {sub}
        </span>
      </span>
    </div>
  );
}
