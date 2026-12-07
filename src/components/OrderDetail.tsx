"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { CampusMap } from "@/components/CampusMap";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { Tag, Stamp } from "@/components/ui";
import {
  ACCEPTANCES,
  getLocation,
  getStudent,
  getReview,
  END_TYPE_LABEL,
  STATUS_LABEL,
  type RelayTask,
} from "@/lib/campus";
import { useSession } from "@/lib/auth";
import {
  acceptTask,
  uploadEvidence,
  confirmDelivery,
  useLiveOps,
} from "@/lib/live-ops";
import { statusTone } from "@/lib/map-colors";
import { AppealComposer } from "@/components/AppealComposer";
import { RewardTopUp } from "@/components/RewardTopUp";

const FLOW = ["已接单", "前往取物", "已取物", "前往送达", "已上传凭证", "确认完成"];

/** 由 TaskAcceptance 的时间戳推导当前进度 */
function stepOf(a: (typeof ACCEPTANCES)[number]): number {
  if (a.publisherConfirmedAt || a.acceptorConfirmedAt) return 5;
  if (a.endedAt) return 4;
  if (a.pickedUpAt) return 3;
  if (a.acceptedAt) return 1;
  return 0;
}

export function OrderDetail({ task }: { task: RelayTask }) {
  const { user } = useSession();
  const { acceptanceOf, topUpOf } = useLiveOps();
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const pickup = getLocation(task.pickupId);
  const delivery = getLocation(task.deliveryId);

  // 该委托的真实接单记录（TaskAcceptance）+ 本次演示中新增的接单
  const dbAcc = ACCEPTANCES.find((a) => a.taskId === task.id);
  const liveAcc = acceptanceOf(task.id);
  const acc = liveAcc ?? dbAcc;
  const realStep = acc ? stepOf(acc as (typeof ACCEPTANCES)[number]) : 0;
  const publisher = getStudent(task.publisherId);
  const review = acc ? getReview(acc.id) : undefined;

  /* 委托人追加的报酬 */
  const topUp = topUpOf(task.id);
  const totalReward = task.reward + (topUp?.total ?? 0);
  const isPublisher = !!user && user.id === task.publisherId;

  /* ---------- 操作 ---------- */

  const onAccept = () => {
    if (!user) {
      setNotice({ kind: "err", text: "请先登录后再接单" });
      return;
    }
    if (user.id === task.publisherId) {
      setNotice({ kind: "err", text: "不能接自己发布的委托" });
      return;
    }
    const res = acceptTask(task.id, user.id);
    if (res.ok) {
      setNotice({ kind: "ok", text: "接单成功，报酬已从委托人余额转入冻结" });
    } else {
      setNotice({ kind: "err", text: res.error });
    }
  };

  const onEvidence = (stage: "PICKUP" | "DELIVERY") => {
    const res = uploadEvidence(task.id, stage);
    setNotice(
      res.ok
        ? { kind: "ok", text: stage === "PICKUP" ? "取物凭证已上传" : "送达凭证已上传" }
        : { kind: "err", text: res.error },
    );
  };

  const onConfirm = () => {
    const res = confirmDelivery(task.id, "acceptor");
    setNotice(res.ok ? { kind: "ok", text: "已确认交付，等待委托人确认" } : { kind: "err", text: res.error });
  };

  // 事件时间线：用真实时间戳
  const timeline: { label: string; detail: string }[] = acc
    ? [
        { label: "已接单", detail: `${acc.acceptedAt} · ${acc.acceptorId} 接单` },
        { label: "前往取物", detail: "等待取物凭证" },
        {
          label: "已取物",
          detail: acc.pickedUpAt ? `${acc.pickedUpAt} · 取物凭证已上传` : "尚未取物",
        },
        { label: "前往送达", detail: "等待送达凭证" },
        {
          label: "已上传凭证",
          detail: acc.evidence.length
            ? `${acc.evidence.length} 份凭证 · ${acc.evidence.map((e) => e.stage).join(" / ")}`
            : "暂无凭证",
        },
        {
          label: "确认完成",
          detail: acc.publisherConfirmedAt
            ? `${acc.publisherConfirmedAt} · 委托人已确认`
            : acc.acceptorConfirmedAt
              ? `${acc.acceptorConfirmedAt} · 代理人已确认`
              : "等待委托人确认",
        },
      ]
    : FLOW.map((f) => ({ label: f, detail: "等待接单" }));

  return (
    <main className="min-h-svh bg-paper pt-16">
      <Nav />
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-6">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono-ui text-[11px] tracking-[0.12em] text-ink-3 sm:tracking-[0.2em]">{task.code}</span>
              <Tag tone={statusTone(task.status)}>
                {STATUS_LABEL[task.status]}
              </Tag>
            </div>
            <h1 className="mt-2.5 font-display text-[clamp(1.7rem,3.4vw,2.6rem)] leading-tight">
              {task.title}
            </h1>
          </div>

          <div className="flex w-full items-end justify-between gap-4 sm:w-auto sm:gap-6">
            <div className="text-right">
              <div className="font-mono-ui text-[10px] uppercase tracking-[0.12em] text-ink-3 sm:text-[9.5px] sm:tracking-[0.2em]">报酬</div>
              <div className="font-display text-[clamp(28px,9vw,40px)] leading-none text-brick">¥{totalReward}</div>
              {topUp && topUp.total > 0 && (
                <div className="mt-1 font-mono-ui text-[9.5px] text-ink-3">
                  含追加 ¥{topUp.total}
                </div>
              )}
            </div>
            <div className="text-right">
              <div className="font-mono-ui text-[10px] uppercase tracking-[0.12em] text-ink-3 sm:text-[9.5px] sm:tracking-[0.2em]">截止</div>
              <div className="font-mono-ui text-[14px] text-ink sm:text-[15px]">{task.deadline}</div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-5">
            <div className="relative h-[240px] overflow-hidden border border-ink/15 sm:h-[340px]">
              <CampusMap pickupId={task.pickupId} deliveryId={task.deliveryId} showRoute />
              <div className="pointer-events-none absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate bg-ink/90 px-2.5 py-1 font-mono-ui text-[9.5px] uppercase tracking-[0.14em] text-paper">
                Route · {pickup?.name} → {delivery?.name}
              </div>
            </div>

            <div className="border border-ink/15 bg-paper">
              <div className="border-b border-line px-5 py-3.5">
                <span className="font-display text-[15px]">物品清单</span>
                <span className="ml-3 font-mono-ui text-[10px] text-ink-3">{task.items.length} 件</span>
              </div>
              <div className="divide-y divide-line">
                {task.items.map((it, i) => (
                  <div key={it.name} className="flex items-start gap-3 px-4 py-4 sm:gap-4 sm:px-5">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-dashed border-ink/20 bg-paper-2/50 sm:h-16 sm:w-16">
                      <span className="font-mono-ui text-[9px] text-ink-3">无图</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-mono-ui text-[9.5px] text-ink-3">#{i + 1}</span>
                        <span className="min-w-0 font-sans text-[14px]">{it.name}</span>
                        <span className="font-mono-ui text-[11px] text-ink-3">×{it.count}</span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <Tag>{it.category}</Tag>
                        {it.tags.map((t) => (
                          <Tag key={t} tone="brick">{t}</Tag>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-ink/15 bg-paper p-5">
              <div className="font-display text-[15px]">订单事件</div>
              <div className="mt-5">
                {FLOW.map((f, i) => {
                  const done = i < realStep;
                  const current = i === realStep;
                  return (
                    <div key={f} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <motion.span
                          initial={false}
                          animate={{ scale: current ? [1, 1.25, 1] : 1 }}
                          transition={{ duration: 1.6, repeat: current ? Infinity : 0 }}
                          className={`mt-0.5 h-3 w-3 shrink-0 rounded-full border-2 ${
                            done
                              ? "border-forest bg-forest"
                              : current
                                ? "border-brick bg-brick"
                                : "border-ink/20 bg-paper"
                          }`}
                        />
                        {i < FLOW.length - 1 && (
                          <span className={`w-px flex-1 ${done ? "bg-forest" : "bg-ink/12"}`} style={{ minHeight: 26 }} />
                        )}
                      </div>
                      <div className="flex-1 pb-4">
                        <div className={`font-sans text-[13px] ${done ? "text-ink" : current ? "text-brick" : "text-ink-3/55"}`}>
                          {f}
                        </div>
                        {(done || current) && (
                          <div className="mt-0.5 font-mono-ui text-[9.5px] text-ink-3">
                            {timeline[i]?.detail}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <div className="border border-ink/15 bg-paper p-5">
              <div className="font-mono-ui text-[9.5px] uppercase tracking-[0.2em] text-ink-3">Addresses</div>
              <div className="mt-4 space-y-4">
                <div className="flex gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brick text-[9px] text-paper">取</span>
                  <div>
                    <div className="font-display text-[15px]">{pickup?.name}</div>
                    <div className="mt-0.5 font-mono-ui text-[10px] text-ink-3">
                      {pickup?.type} · {pickup?.lon.toFixed(4)}°E, {pickup?.lat.toFixed(4)}°N
                    </div>
                    <div className="mt-1 font-sans text-[12px] text-ink-2">{task.pickupDetail}</div>
                  </div>
                </div>
                <div className="ml-[7px] h-4 border-l border-dashed border-ink/25" />
                <div className="flex gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest text-[9px] text-paper">送</span>
                  <div>
                    <div className="font-display text-[15px]">{delivery?.name}</div>
                    <div className="mt-0.5 font-mono-ui text-[10px] text-ink-3">
                      {delivery?.type} · {delivery?.lon.toFixed(4)}°E, {delivery?.lat.toFixed(4)}°N
                    </div>
                    <div className="mt-1 font-sans text-[12px] text-ink-2">{task.deliveryDetail}</div>
                  </div>
                </div>
              </div>
            </div>

            <div id="evidence" className="scroll-mt-24 border border-ink/15 bg-paper p-5">
              <div className="font-display text-[15px]">交付凭证</div>
              {acc && acc.evidence.length > 0 ? (
                <div className="mt-4 space-y-2">
                  {acc.evidence.map((e, i) => (
                    <div
                      key={i}
                      className="flex flex-wrap items-center gap-2 border border-forest/30 bg-forest/6 px-3 py-2.5 sm:flex-nowrap sm:gap-3 sm:px-3.5 sm:py-3"
                    >
                      <svg width="26" height="26" viewBox="0 0 34 34" className="shrink-0">
                        <path
                          d="M7 17.5 L14 24 L27 10"
                          fill="none"
                          stroke="var(--color-forest)"
                          strokeWidth="2.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <div className="min-w-0 flex-1">
                        <div className="font-sans text-[13px]">
                          {e.stage === "PICKUP" ? "取物凭证" : "送达凭证"}
                          <span className="mt-0.5 block font-mono-ui text-[9.5px] text-ink-3 sm:ml-2 sm:mt-0 sm:inline">
                            evidence_stage = {e.stage}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate font-mono-ui text-[9.5px] text-ink-3">
                          {e.path}
                        </div>
                      </div>
                      <Stamp text={e.stage} color="var(--color-forest)" rot={-6} className="px-2 py-1 text-[9px] sm:px-3 sm:py-1.5 sm:text-[11px]" />
                    </div>
                  ))}
                  {acc.endedAt && (
                    <div className="mt-1 font-mono-ui text-[9.5px] text-ink-3">
                      结束时间 {acc.endedAt}（服务器记录）
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-4 border border-dashed border-ink/25 bg-paper-2/40 px-4 py-8 text-center">
                  <span className="font-sans text-[13px] text-ink-3">
                    {acc ? "该接单尚无凭证记录" : "该委托尚未被接单"}
                  </span>
                </div>
              )}
            </div>

            <div className="border border-ink/15 bg-paper p-4 sm:p-5">
              <div className="font-display text-[15px]">报酬记录</div>
              <div className="mt-3 space-y-2 font-mono-ui text-[11px]">
                <div className="flex justify-between gap-3">
                  <span className="text-ink-3">Task.reward 委托报酬</span>
                  <span className="shrink-0 text-ink-2">¥{task.reward}</span>
                </div>
                {topUp && topUp.total > 0 && (
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-3">追加奖励 TOPUP</span>
                    <span className="shrink-0 text-ink-2">+¥{topUp.total}</span>
                  </div>
                )}
                <div className="flex justify-between gap-3 border-t border-line pt-2">
                  <span className="text-ink-3">当前应付总额</span>
                  <span className="shrink-0 font-semibold text-brick">¥{totalReward}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-ink-3">委托人 {task.publisherId}</span>
                  <span className="shrink-0 text-ink-2">{publisher?.name ?? "—"}</span>
                </div>
                {acc ? (
                  <div className="flex flex-col gap-0.5 border-t border-line pt-2 sm:flex-row sm:justify-between sm:gap-3">
                    <span className="min-w-0 text-ink-3">
                      接单人 {acc.acceptorId} · {acc.endType ? END_TYPE_LABEL[acc.endType] : "进行中"}
                    </span>
                    <span className="shrink-0 text-forest">
                      {acc.endType === "COMPLETED" ? `¥${totalReward} 已结算` : `¥${totalReward} 冻结中`}
                    </span>
                  </div>
                ) : (
                  <div className="flex justify-between gap-3 border-t border-line pt-2">
                    <span className="text-ink-3">接单时锁定金额</span>
                    <span className="shrink-0 text-forest">¥{totalReward}</span>
                  </div>
                )}
              </div>

              {review && (
                <div className="mt-4 border-t border-line pt-4">
                  <span className="font-mono-ui text-[9.5px] uppercase tracking-[0.18em] text-ink-3">
                    Review 评价
                  </span>
                  <div className="mt-1.5 font-sans text-[13px]">{review.content}</div>
                  <div className="mt-1 font-mono-ui text-[9.5px] text-ink-3">
                    {review.rating} · {review.createdAt}
                  </div>
                </div>
              )}
            </div>

            {/* 委托人追加报酬 */}
            {isPublisher && (
              <RewardTopUp
                taskId={task.id}
                publisherId={task.publisherId}
                currentReward={task.reward}
                accepted={!!acc}
              />
            )}

            {/* 操作区 */}
            <div className="border border-ink/15 bg-paper p-4 sm:p-5">
              {notice && (
                <div
                  className={`mb-4 border px-3.5 py-2.5 font-sans text-[12.5px] ${
                    notice.kind === "ok"
                      ? "border-forest/35 bg-forest/8 text-forest"
                      : "border-brick/35 bg-brick/8 text-brick"
                  }`}
                >
                  {notice.text}
                </div>
              )}

              {!acc ? (
                <>
                  <div className="font-display text-[15px]">我要接这一单</div>
                  <p className="mt-1.5 font-sans text-[12px] leading-relaxed text-ink-3">
                    接单后报酬从委托人余额转入冻结余额，双方确认完成才结算给你。
                  </p>
                  <button
                    type="button"
                    onClick={onAccept}
                    className="mt-4 flex min-h-[46px] w-full items-center justify-center bg-ink px-4 py-3 text-center font-sans text-[13px] text-paper transition-colors hover:bg-forest-deep"
                  >
                    我要接这一单
                  </button>
                </>
              ) : (
                <>
                  <div className="font-display text-[15px]">履约操作</div>
                  <p className="mt-1.5 font-sans text-[12px] leading-relaxed text-ink-3">
                    接单人 {acc.acceptorId} · {acc.endType ? END_TYPE_LABEL[acc.endType] : "进行中"}
                  </p>

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => onEvidence("PICKUP")}
                      className="flex min-h-[46px] flex-1 items-center justify-center border border-ink/25 px-4 py-3 text-center font-sans text-[13px] text-ink transition-colors hover:border-forest hover:text-forest"
                    >
                      上传取物凭证
                    </button>
                    <button
                      type="button"
                      onClick={() => onEvidence("DELIVERY")}
                      className="flex min-h-[46px] flex-1 items-center justify-center border border-ink/25 px-4 py-3 text-center font-sans text-[13px] text-ink transition-colors hover:border-forest hover:text-forest"
                    >
                      上传送达凭证
                    </button>
                    <button
                      type="button"
                      onClick={onConfirm}
                      className="flex min-h-[46px] flex-1 items-center justify-center bg-forest px-4 py-3 text-center font-sans text-[13px] text-paper transition-colors hover:bg-forest-deep"
                    >
                      确认交付
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Link
                href={`/order/${task.id}#evidence`}
                className="flex min-h-[46px] flex-1 items-center justify-center bg-ink px-4 py-3 text-center font-sans text-[13px] text-paper transition-colors hover:bg-forest-deep"
              >
                {acc ? "查看凭证与结算" : "查看详情与结算"}
              </Link>
              <Link
                href="/my-relay/appeal"
                className="flex min-h-[46px] items-center justify-center border border-ink/25 px-4 py-3 font-sans text-[13px] text-ink-3 transition-colors hover:border-brick hover:text-brick"
              >
                申诉 / 账本
              </Link>
            </div>

            {/* 发起申诉 —— 登录后即可提交，管理员与普通用户都可以 */}
            {user && (
              <AppealComposer
                userId={user.id}
                taskId={task.id}
                onSubmitted={() =>
                  setNotice({ kind: "ok", text: "申诉已提交，等待管理员核实处理" })
                }
              />
            )}
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
