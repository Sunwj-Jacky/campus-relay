"use client";

import { useState } from "react";
import Link from "next/link";
import { getContact, getPublicProfile, getLocalPublicProfile, getTask } from "@/lib/campus";
import { requestContact, resolveContactRequest, useLiveOps } from "@/lib/live-ops";
import { maskContact } from "@/lib/contact-mask";

/* ============================================================
   联系方式交换
   ------------------------------------------------------------
   规则：
     · 联系方式属于隐私信息，默认对所有人隐藏
     · 想要对方的联系方式 → 点「申请获取联系方式」
     · 对方同意之后，申请方才能看到
     · 对方拒绝后，申请方会看到「对方已拒绝」，可重新申请
     · 单号位置可以公开看到对方的信誉分与公开信息，
       但看不到联系方式等隐私内容
     · **手机号与微信号一律脱敏后展示**，完整值需用户主动点击
       「复制完整联系方式」取得（官方 framework/security.md）
   ============================================================ */

export function ContactExchange({
  taskId,
  requesterId,
  targetId,
  targetName,
  compact = false,
  mini = false,
  onNotice,
}: {
  taskId: number;
  /** 当前用户（申请方 / 被申请方都可能是他） */
  requesterId: string;
  /** 对方的用户主码 */
  targetId: string;
  targetName?: string;
  compact?: boolean;
  /** 小程序配色 */
  mini?: boolean;
  onNotice?: (kind: "ok" | "err", text: string) => void;
}) {
  const { contactRequestOf } = useLiveOps();
  const [busy, setBusy] = useState(false);

  const req = contactRequestOf(taskId, requesterId, targetId);
  const approved = req?.status === "APPROVED";
  const pending = req?.status === "PENDING";
  const rejected = req?.status === "REJECTED";

  const contact = approved ? getContact(targetId) : undefined;
  /* 脱敏展示 —— 完整值只在用户主动点击复制时进入剪贴板 */
  const masked = contact ? maskContact(contact) : "";
  const profile = getPublicProfile(targetId) ?? getLocalPublicProfile(targetId);

  const onCopy = async () => {
    if (!contact) return;
    try {
      await navigator.clipboard.writeText(contact);
      onNotice?.("ok", "已复制，去微信粘贴给对方");
    } catch {
      onNotice?.("err", "复制失败，请手动记录");
    }
  };

  const onRequest = () => {
    setBusy(true);
    const res = requestContact(taskId, requesterId, targetId);
    setBusy(false);
    onNotice?.(
      res.ok ? "ok" : "err",
      res.ok ? "申请已发送，等对方同意后就能看到联系方式" : res.error,
    );
  };

  return (
    <div
      className={
        compact
          ? "rounded-[10px] border border-[#eee] bg-[#fafafa] p-3.5"
          : "border border-ink/15 bg-paper p-4 sm:p-5"
      }
    >
      <div
        className={
          compact
            ? "text-[13.5px] font-medium text-[#252525]"
            : "font-display text-[15px]"
        }
      >
        联系方式
      </div>

      {/* 公开档案 —— 信誉分这些是公开的 */}
      {profile && (
        <div className={`${compact ? "mt-2" : "mt-3"} flex flex-wrap items-center gap-2`}>
          <span
            className={
              compact
                ? "m-tag m-tag-gray"
                : "inline-flex items-center border border-line px-2 py-[3px] font-mono-ui text-[10px] text-ink-3"
            }
          >
            信誉分 {profile.score}
          </span>
          <span
            className={
              compact
                ? "m-tag m-tag-gray"
                : "inline-flex items-center border border-line px-2 py-[3px] font-mono-ui text-[10px] text-ink-3"
            }
          >
            完成 {profile.completedCount} 单
          </span>
          <span
            className={
              compact
                ? "m-tag m-tag-gray"
                : "inline-flex items-center border border-line px-2 py-[3px] font-mono-ui text-[10px] text-ink-3"
            }
          >
            接单 {profile.acceptedCount} 单
          </span>
        </div>
      )}

      <p
        className={
          compact
            ? "mt-2 text-[11.5px] leading-relaxed text-[#999]"
            : "mt-2.5 font-sans text-[12px] leading-relaxed text-ink-3"
        }
      >
        联系方式属于隐私信息，对方同意交换申请后才会显示给你。
      </p>

      {/* 状态区 */}
      <div className={compact ? "mt-2.5" : "mt-3.5"}>
        {approved ? (
          contact ? (
            <div
              className={
                compact
                  ? "rounded-[8px] bg-[#eaf7f1] px-3 py-2 text-[12.5px] text-[#20a66a]"
                  : "border border-forest/35 bg-forest/8 px-3.5 py-2.5 font-sans text-[13px] text-forest"
              }
            >
              <div>
                {targetName ?? "对方"}的联系方式：
                <span className="font-semibold">{masked}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="text-[11px] opacity-75">已脱敏显示，点击可复制完整联系方式</span>
                <button
                  type="button"
                  onClick={onCopy}
                  className={
                    compact
                      ? "m-btn m-btn-red-soft !min-h-[30px] !px-3 !text-[12px]"
                      : "flex min-h-[32px] items-center justify-center border border-forest/40 px-2.5 font-sans text-[12px] text-forest transition-colors hover:bg-forest hover:text-paper"
                  }
                >
                  复制完整联系方式
                </button>
              </div>
            </div>
          ) : (
            <div
              className={
                compact
                  ? "rounded-[8px] bg-[#f6f6f6] px-3 py-2 text-[12px] text-[#999]"
                  : "border border-line bg-paper-2/40 px-3.5 py-2.5 font-sans text-[12.5px] text-ink-3"
              }
            >
              对方已同意，但他还没有填写联系方式。
            </div>
          )
        ) : pending ? (
          <div
            className={
              compact
                ? "rounded-[8px] bg-[#fff7e6] px-3 py-2 text-[12.5px] text-[#b7791f]"
                : "border border-mustard/35 bg-mustard/8 px-3.5 py-2.5 font-sans text-[12.5px] text-mustard-deep"
            }
          >
            申请已发出，等 {targetName ?? "对方"} 同意。
            <span className="mt-0.5 block text-[11px] opacity-75">
              对方同意后会收到提醒，也可以在「消息」里看到进展。
            </span>
          </div>
        ) : rejected ? (
          /* 对方拒绝了 —— 明确告诉用户发生了什么 */
          <div
            className={
              compact
                ? "rounded-[8px] bg-[#f6f6f6] px-3 py-2 text-[12.5px] text-[#777]"
                : "border border-line bg-paper-2/40 px-3.5 py-2.5 font-sans text-[12.5px] text-ink-3"
            }
          >
            {targetName ?? "对方"}拒绝了这次申请。
            <span className="mt-0.5 block text-[11px] opacity-75">
              联系方式始终属于隐私信息，你可以说明情况后重新申请。
            </span>
            <button
              type="button"
              onClick={onRequest}
              disabled={busy}
              className={
                compact
                  ? "m-btn m-btn-red-soft mt-2 !min-h-[34px] w-full !text-[12.5px]"
                  : "mt-2 flex min-h-[38px] w-full items-center justify-center border border-ink/25 px-3 font-sans text-[12.5px] text-ink-2 transition-colors hover:bg-ink hover:text-paper"
              }
            >
              重新申请
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onRequest}
            disabled={busy}
            className={
              compact
                ? "m-btn m-btn-red-soft !min-h-[38px] w-full !text-[13px]"
                : "flex min-h-[44px] w-full items-center justify-center bg-ink px-4 py-3 font-sans text-[13px] text-paper transition-colors hover:bg-forest-deep disabled:opacity-60"
            }
          >
            申请获取联系方式
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- 被申请方：同意 / 拒绝 ---------- */

export function ContactRequestInbox({
  requesterId,
  compact = false,
  mini = false,
  onNotice,
}: {
  requesterId: string;
  compact?: boolean;
  /** 小程序配色（同时把订单链接指向手机端路径） */
  mini?: boolean;
  onNotice?: (kind: "ok" | "err", text: string) => void;
}) {
  const { incomingContactRequests } = useLiveOps();
  const list = incomingContactRequests(requesterId);

  if (list.length === 0) return null;

  const decide = (id: number, status: "APPROVED" | "REJECTED") => {
    const res = resolveContactRequest(id, status, requesterId);
    onNotice?.(
      res.ok ? "ok" : "err",
      res.ok
        ? status === "APPROVED"
          ? "已同意，对方现在可以看到你的联系方式"
          : "已拒绝该申请"
        : res.error,
    );
  };

  return (
    <div
      className={
        compact
          ? "rounded-[10px] border border-[#e5483f]/30 bg-[#fff5f4] p-3.5"
          : "border border-brick/30 bg-brick/6 p-4 sm:p-5"
      }
    >
      <div
        className={
          compact
            ? "text-[13.5px] font-medium text-[#252525]"
            : "font-display text-[15px]"
        }
      >
        联系方式申请（{list.length}）
      </div>
      <div className="mt-1 text-[11px] leading-relaxed text-[#999]">
        对方想与你联系，同意后你的联系方式才会对他可见。
      </div>
      <div className={compact ? "mt-2 space-y-2" : "mt-3 space-y-3"}>
        {list.map((r) => {
          const who = getPublicProfile(r.requesterId) ?? getLocalPublicProfile(r.requesterId);
          const task = getTask(r.taskId);
          return (
            <div
              key={r.id}
              className={
                compact
                  ? "rounded-[8px] bg-white px-3 py-2.5"
                  : "border border-line bg-paper px-3.5 py-3"
              }
            >
              <div
                className={
                  compact
                    ? "text-[12.5px] font-medium text-[#333]"
                    : "font-sans text-[13.5px]"
                }
              >
                {who?.name ?? r.requesterId}
                <span className="ml-2 font-mono text-[11px] text-[#aaa]">{r.requesterId}</span>
              </div>
              <div className="mt-1 text-[11.5px] text-[#999]">{r.createdAt}</div>
              {/* 标明是哪一单发来的 —— 避免不知道该不该同意 */}
              {task && (
                <div className="mt-1.5 text-[11.5px] leading-relaxed text-[#777]">
                  来自委托{' '}
                  <Link
                    href={mini ? `/mobile/order/${task.id}` : `/order/${task.id}`}
                    className="text-[#ae112a] underline underline-offset-2"
                  >
                    CR—{String(task.id).padStart(6, "0")} {task.title}
                  </Link>
                </div>
              )}
              {r.message && (
                <div className="mt-1 text-[12px] leading-relaxed text-[#777]">{r.message}</div>
              )}
              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => decide(r.id, "APPROVED")}
                  className={
                    compact
                      ? "m-btn m-btn-red !min-h-[34px] flex-1 !text-[12.5px]"
                      : "flex min-h-[38px] flex-1 items-center justify-center bg-brick px-3 font-sans text-[12.5px] text-paper"
                  }
                >
                  同意
                </button>
                <button
                  type="button"
                  onClick={() => decide(r.id, "REJECTED")}
                  className={
                    compact
                      ? "m-btn m-btn-ghost !min-h-[34px] flex-1 !text-[12.5px]"
                      : "flex min-h-[38px] flex-1 items-center justify-center border border-ink/25 px-3 font-sans text-[12.5px] text-ink-3"
                  }
                >
                  拒绝
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
