"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CampusMap } from "@/components/CampusMap";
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
import { acceptTask, uploadEvidence, confirmDelivery, useLiveOps } from "@/lib/live-ops";
import { useSafeBack } from "@/lib/nav-helpers";
import { AppealComposer } from "@/components/AppealComposer";
import { RewardTopUp } from "@/components/RewardTopUp";
import { MSection } from "../../shell";
import { IBack, ICheck, ICamera, IClock, IHome } from "../../icons";

/* ============================================================
   手机端订单详情
   ============================================================ */

const FLOW = ["已接单", "前往取物", "已取物", "前往送达", "已上传凭证", "确认完成"];

function stepOf(a: (typeof ACCEPTANCES)[number]): number {
  if (a.publisherConfirmedAt || a.acceptorConfirmedAt) return 5;
  if (a.endedAt) return 4;
  if (a.pickedUpAt) return 3;
  if (a.acceptedAt) return 1;
  return 0;
}

export default function MobileOrderDetail({ task }: { task: RelayTask }) {
  const router = useRouter();
  const goBack = useSafeBack("/mobile/hall");
  const { user } = useSession();
  const { acceptanceOf, topUpOf } = useLiveOps();
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const pickup = getLocation(task.pickupId);
  const delivery = getLocation(task.deliveryId);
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
    setNotice(
      res.ok
        ? { kind: "ok", text: "接单成功，报酬已从委托人余额转入冻结" }
        : { kind: "err", text: res.error },
    );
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
    setNotice(
      res.ok ? { kind: "ok", text: "已确认交付，等待委托人确认" } : { kind: "err", text: res.error },
    );
  };

  const timeline = acc
    ? [
        { label: FLOW[0], detail: `${acc.acceptedAt} · ${acc.acceptorId} 接单` },
        { label: FLOW[1], detail: "等待取物凭证" },
        {
          label: FLOW[2],
          detail: acc.pickedUpAt ? `${acc.pickedUpAt} · 取物凭证已上传` : "尚未取物",
        },
        { label: FLOW[3], detail: "等待送达凭证" },
        {
          label: FLOW[4],
          detail: acc.evidence.length
            ? `${acc.evidence.length} 份凭证 · ${acc.evidence.map((e) => e.stage).join(" / ")}`
            : "暂无凭证",
        },
        {
          label: FLOW[5],
          detail: acc.publisherConfirmedAt
            ? `${acc.publisherConfirmedAt} · 委托人已确认`
            : acc.acceptorConfirmedAt
              ? `${acc.acceptorConfirmedAt} · 代理人已确认`
              : "等待委托人确认",
        },
      ]
    : FLOW.map((f) => ({ label: f, detail: "等待接单" }));

  return (
    <div className="m-shell">
      {/* 顶部栏 */}
      <header className="m-topbar !bg-white !text-[#252525] border-b border-[#eee]">
        <div className="m-topbar-in">
          <button
            type="button"
            onClick={goBack}
            className="m-icon-btn"
            aria-label="返回"
          >
            <IBack />
          </button>
          <div className="m-topbar-title">订单详情</div>
          {/* 始终可用的「回首页」入口：
              直接访问链接时 history 里没有上一页，返回键会失效，
              所以额外提供首页图标按钮。 */}
          <button
            type="button"
            onClick={() => router.push("/mobile")}
            className="m-icon-btn"
            aria-label="返回首页"
          >
            <IHome size={21} />
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-[520px]">
        {/* 标题块 */}
        <div className="bg-white px-4 pb-4 pt-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-[#aaa]">{task.code}</span>
            <span
              className={`m-tag ${
                task.status === "OPEN"
                  ? "m-tag-red"
                  : task.status === "COMPLETED"
                    ? "m-tag-green"
                    : "m-tag-orange"
              }`}
            >
              {STATUS_LABEL[task.status]}
            </span>
          </div>
          <h1 className="mt-1.5 text-[17px] font-semibold leading-snug">{task.title}</h1>

          <div className="mt-3 flex items-end justify-between">
            <div>
              <div className="text-[11.5px] text-[#aaa]">委托报酬</div>
              <div className="m-task-price mt-0.5 !text-[26px]">
                <small>¥</small>
                {totalReward}
              </div>
              <div className="mt-0.5 text-[11px] text-[#aaa]">
                {topUp && topUp.total > 0 ? `模拟币 · 含追加 ¥${topUp.total}` : "模拟币"}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11.5px] text-[#aaa]">截止送达</div>
              <div className="mt-1 text-[13px] text-[#555]">{task.deadline}</div>
            </div>
          </div>
        </div>

        {/* 地图 */}
        <div className="m-section !mt-2">
          <div className="h-[200px] w-full">
            <CampusMap pickupId={task.pickupId} deliveryId={task.deliveryId} showRoute />
          </div>
          <div className="px-4 py-2.5 text-[11.5px] text-[#999]">
            取 {pickup?.name} → 送 {delivery?.name}
          </div>
        </div>

        {/* 物品清单 */}
        <MSection title="物品清单" extra={`${task.items.length} 件`}>
          {task.items.map((it, i) => (
            <div key={it.id} className="m-row !min-h-0">
              <span className="flex h-[48px] w-[48px] flex-shrink-0 items-center justify-center rounded-[8px] bg-[#f6f6f6] text-[11px] text-[#bbb]">
                无图
              </span>
              <span className="m-row-main">
                <span className="m-row-title block">
                  <span className="mr-1.5 text-[11px] text-[#aaa]">#{i + 1}</span>
                  {it.name}
                  {it.count > 1 && <span className="ml-1 text-[#aaa]">×{it.count}</span>}
                </span>
                <span className="mt-1 flex flex-wrap gap-1">
                  <span className="m-tag m-tag-gray">{it.category}</span>
                  {it.tags.map((tg) => (
                    <span key={tg} className="m-tag m-tag-red">
                      {tg}
                    </span>
                  ))}
                </span>
              </span>
            </div>
          ))}
        </MSection>

        {/* 取送地址 */}
        <MSection title="取送地址">
          <div className="px-4 pb-3 pt-1">
            <AddrRow badge="取" name={pickup?.name ?? "—"} meta={pickup} detail={task.pickupDetail} />
            <AddrRow badge="送" name={delivery?.name ?? "—"} meta={delivery} detail={task.deliveryDetail} />
          </div>
        </MSection>

        {/* 订单事件 */}
        <MSection title="订单事件">
          <div className="px-4 py-2">
            {timeline.map((t, i) => {
              const done = i < realStep;
              const current = i === realStep;
              return (
                <div key={t.label} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      className={`mt-1 h-[10px] w-[10px] flex-shrink-0 rounded-full border-2 ${
                        done
                          ? "border-[#20a66a] bg-[#20a66a]"
                          : current
                            ? "border-[#e5483f] bg-[#e5483f]"
                            : "border-[#ddd] bg-white"
                      }`}
                    />
                    {i < timeline.length - 1 && (
                      <span className={`w-[2px] flex-1 ${done ? "bg-[#20a66a]" : "bg-[#eee]"}`} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 pb-4">
                    <div
                      className={`text-[13.5px] font-medium ${
                        done ? "text-[#252525]" : current ? "text-[#e5483f]" : "text-[#bbb]"
                      }`}
                    >
                      {t.label}
                    </div>
                    {(done || current) && (
                      <div className="mt-0.5 text-[11.5px] text-[#999]">{t.detail}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </MSection>

        {/* 交付凭证 */}
        <MSection title="交付凭证">
          <div id="evidence" className="scroll-mt-20" />
          {acc && acc.evidence.length > 0 ? (
            <>
              {acc.evidence.map((e, i) => (
                <div key={i} className="m-row !min-h-0">
                  <span className="flex h-[28px] w-[28px] flex-shrink-0 items-center justify-center rounded-full bg-[#eaf7f1] text-[#20a66a]">
                    <ICheck size={15} />
                  </span>
                  <span className="m-row-main">
                    <span className="m-row-title block">
                      {e.stage === "PICKUP" ? "取物凭证" : "送达凭证"}
                    </span>
                    <span className="m-row-sub block">
                      {e.stage} · {e.path}
                    </span>
                  </span>
                  <ICamera size={18} className="flex-shrink-0 text-[#ccc]" />
                </div>
              ))}
              {acc.endedAt && (
                <div className="m-row !min-h-0">
                  <span className="m-row-icon">
                    <IClock size={15} />
                  </span>
                  <span className="m-row-main">
                    <span className="m-row-title block">结束时间</span>
                    <span className="m-row-sub block">{acc.endedAt}（服务器记录）</span>
                  </span>
                </div>
              )}
            </>
          ) : (
            <div className="m-empty !py-8">
              <div className="m-empty-sub">
                {acc ? "该接单尚无凭证记录" : "该委托尚未被接单"}
              </div>
            </div>
          )}
        </MSection>

        {/* 报酬记录 */}
        <MSection title="报酬记录">
          <div className="px-4 py-1">
            <KV k="委托报酬" v={`¥${task.reward}`} strong />
            {topUp && topUp.total > 0 && (
              <KV k="追加奖励 TOPUP" v={`+¥${topUp.total}`} />
            )}
            <KV k="当前应付总额" v={`¥${totalReward}`} strong />
            <KV k="委托人" v={`${publisher?.name ?? "—"}（${task.publisherId}）`} />
            {acc ? (
              <>
                <KV
                  k="接单人"
                  v={`${acc.acceptorId} · ${acc.endType ? END_TYPE_LABEL[acc.endType] : "进行中"}`}
                />
                <KV
                  k="结算状态"
                  v={
                    acc.endType === "COMPLETED" ? `¥${totalReward} 已结算` : `¥${totalReward} 冻结中`
                  }
                />
              </>
            ) : (
              <KV k="接单时锁定金额" v={`¥${totalReward}`} />
            )}
          </div>

          {review && (
            <div className="border-t border-[#eee] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="m-tag m-tag-green">{review.rating === "GOOD" ? "好评" : review.rating === "BAD" ? "差评" : "中评"}</span>
                <span className="text-[11.5px] text-[#aaa]">{review.createdAt}</span>
              </div>
              <div className="mt-2 text-[13px] leading-relaxed text-[#555]">{review.content}</div>
            </div>
          )}
        </MSection>

        {/* 委托人追加报酬 */}
        {isPublisher && (
          <div className="px-4 pt-3">
            <RewardTopUp
              taskId={task.id}
              publisherId={task.publisherId}
              currentReward={task.reward}
              accepted={!!acc}
              compact
            />
          </div>
        )}

        {/* 发起申诉 —— 登录后即可提交 */}
        {user && (
          <div className="px-4 pt-3">
            <AppealComposer
              userId={user.id}
              taskId={task.id}
              compact
              onSubmitted={() =>
                setNotice({ kind: "ok", text: "申诉已提交，等待管理员核实处理" })
              }
            />
          </div>
        )}
      </div>

      {/* 底部操作 */}
      <div className="m-actionbar">
        <div className="m-actionbar-in">
          <Link href="/mobile/appeal" className="m-btn m-btn-ghost flex-1">
            申诉 / 账本
          </Link>          {!acc ? (
            <button type="button" onClick={onAccept} className="m-btn m-btn-red flex-1">
              我要接这一单
            </button>
          ) : (
            <Link href="#evidence" className="m-btn m-btn-red flex-1">
              查看凭证与结算
            </Link>
          )}
        </div>
      </div>

      {/* 履约操作 */}
      {acc && (
        <div className="mx-auto max-w-[520px] px-4 pb-4">
          {notice && (
            <div
              className={`mb-3 rounded-[8px] px-3 py-2.5 text-[12.5px] leading-relaxed ${
                notice.kind === "ok" ? "bg-[#eaf7f1] text-[#20a66a]" : "bg-[#fff1ef] text-[#e5483f]"
              }`}
            >
              {notice.text}
            </div>
          )}
          <div className="m-card m-card-pad">
            <div className="text-[13.5px] font-medium">履约操作</div>
            <div className="mt-1 text-[11.5px] text-[#999]">
              接单人 {acc.acceptorId} · {acc.endType ? END_TYPE_LABEL[acc.endType] : "进行中"}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => onEvidence("PICKUP")} className="m-btn m-btn-ghost flex-1">
                取物凭证
              </button>
              <button type="button" onClick={() => onEvidence("DELIVERY")} className="m-btn m-btn-ghost flex-1">
                送达凭证
              </button>
              <button type="button" onClick={onConfirm} className="m-btn m-btn-red flex-1">
                确认交付
              </button>
            </div>
          </div>
        </div>
      )}

      {!acc && notice && (
        <div className="mx-auto max-w-[520px] px-4 pb-4">
          <div
            className={`rounded-[8px] px-3 py-2.5 text-[12.5px] leading-relaxed ${
              notice.kind === "ok" ? "bg-[#eaf7f1] text-[#20a66a]" : "bg-[#fff1ef] text-[#e5483f]"
            }`}
          >
            {notice.text}
          </div>
        </div>
      )}
    </div>
  );
}

function AddrRow({
  badge,
  name,
  meta,
  detail,
}: {
  badge: string;
  name: string;
  meta?: { type: string; lon: number; lat: number };
  detail: string;
}) {
  return (
    <div className="flex gap-3 py-2">
      <span className="flex h-[22px] w-[22px] flex-shrink-0 items-center justify-center rounded-full bg-[#fff1ef] text-[11px] font-medium text-[#e5483f]">
        {badge}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[13.5px] font-medium">{name}</div>
        {meta && (
          <div className="mt-0.5 text-[11.5px] text-[#aaa]">
            {meta.type} · {meta.lon.toFixed(4)}°E, {meta.lat.toFixed(4)}°N
          </div>
        )}
        {detail && <div className="mt-1 text-[12px] text-[#777]">{detail}</div>}
      </div>
    </div>
  );
}

function KV({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#f2f2f2] py-2.5 last:border-0">
      <span className="flex-shrink-0 text-[12.5px] text-[#999]">{k}</span>
      <span
        className={`text-right text-[13px] ${strong ? "font-semibold text-[#e5483f]" : "text-[#444]"}`}
      >
        {v}
      </span>
    </div>
  );
}
