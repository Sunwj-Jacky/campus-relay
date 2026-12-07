"use client";

/**
 * 现场操作存储 —— 接单 / 凭证 / 申诉处理的本地状态
 * ------------------------------------------------------------
 * 前端演示阶段：把用户的新操作（接单、上传凭证、确认、申诉审批）
 * 记录到 localStorage，并广播变更事件，让桌面端、手机端、管理台
 * 三个界面读取到同一份最新状态。
 *
 * 后端接入后：这些调用替换为服务端接口，
 * 组件层的调用签名保持不变。
 */

import { useCallback, useSyncExternalStore } from "react";
import type { EndType } from "@/lib/campus";

/* ---------- 键名 ---------- */

const OP_KEY = "campus-relay.ops";
const OP_EVENT = "campus-relay:ops";

/* ---------- 数据结构 ---------- */

/** 一次接单记录 */
export interface LiveAcceptance {
  /** 接单记录 id（本地生成，负数避免与数据库自增 id 冲突） */
  id: number;
  taskId: number;
  acceptorId: string;
  acceptedAt: string;
  pickedUpAt: string;
  acceptorConfirmedAt: string;
  publisherConfirmedAt: string;
  endedAt: string;
  endType: EndType | "";
  endReason: string;
  evidence: { stage: "PICKUP" | "DELIVERY"; path: string; caption: string }[];
}

/** 一条申诉的状态变更 */
export interface LiveAppealDecision {
  appealId: number;
  status: "APPROVED" | "REJECTED" | "PENDING_COMPENSATION";
  resolution: string;
  reviewerId: string;
  reviewedAt: string;
}

export interface LiveOps {
  /** taskId → 接单记录 */
  acceptances: Record<string, LiveAcceptance>;
  /** appealId → 申诉处理结论 */
  appeals: Record<string, LiveAppealDecision>;
  /** 已接单的 taskId 列表 */
  acceptedTaskIds: number[];
}

const EMPTY: LiveOps = { acceptances: {}, appeals: {}, acceptedTaskIds: [] };

/* ---------- 底层存取 ---------- */

let cache: LiveOps | null = null;
let cacheRaw: string | null = null;

function readOps(): LiveOps {
  if (typeof window === "undefined") return EMPTY;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(OP_KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cacheRaw && cache) return cache;
  cacheRaw = raw;
  if (!raw) {
    cache = EMPTY;
    return cache;
  }
  try {
    const parsed = JSON.parse(raw) as LiveOps;
    cache = {
      acceptances: parsed.acceptances ?? {},
      appeals: parsed.appeals ?? {},
      acceptedTaskIds: parsed.acceptedTaskIds ?? [],
    };
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function writeOps(next: LiveOps): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OP_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  cache = next;
  cacheRaw = JSON.stringify(next);
  window.dispatchEvent(new Event(OP_EVENT));
}

/* ---------- 时间戳格式（与数据库一致：YYYY-MM-DD HH:mm:ss） ---------- */

function nowStamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(
    d.getMinutes(),
  )}:${p(d.getSeconds())}`;
}

/* ---------- 操作 ---------- */

export type AcceptResult =
  | { ok: true; acceptance: LiveAcceptance }
  | { ok: false; error: string };

/**
 * 接下这一单。
 * 已接过的单返回原记录，不重复创建。
 */
export function acceptTask(taskId: number, acceptorId: string): AcceptResult {
  const ops = readOps();
  const key = String(taskId);
  const existing = ops.acceptances[key];
  if (existing) {
    return { ok: true, acceptance: existing };
  }

  const acceptance: LiveAcceptance = {
    id: -(Date.now() % 100000),
    taskId,
    acceptorId,
    acceptedAt: nowStamp(),
    pickedUpAt: "",
    acceptorConfirmedAt: "",
    publisherConfirmedAt: "",
    endedAt: "",
    endType: "",
    endReason: "",
    evidence: [],
  };

  writeOps({
    ...ops,
    acceptances: { ...ops.acceptances, [key]: acceptance },
    acceptedTaskIds: [...ops.acceptedTaskIds, taskId],
  });

  return { ok: true, acceptance };
}

/**
 * 上传交接凭证。
 */
export function uploadEvidence(
  taskId: number,
  stage: "PICKUP" | "DELIVERY",
): AcceptResult {
  const ops = readOps();
  const key = String(taskId);
  const acc = ops.acceptances[key];
  if (!acc) return { ok: false, error: "尚未接单，无法上传凭证" };

  const next: LiveAcceptance = {
    ...acc,
    evidence: [
      ...acc.evidence,
      {
        stage,
        path: `uploads/evidence_${taskId}_${stage.toLowerCase()}.svg`,
        caption: stage === "PICKUP" ? "取物凭证" : "送达凭证",
      },
    ],
    pickedUpAt: stage === "PICKUP" && !acc.pickedUpAt ? nowStamp() : acc.pickedUpAt,
  };

  writeOps({
    ...ops,
    acceptances: { ...ops.acceptances, [key]: next },
  });

  return { ok: true, acceptance: next };
}

/**
 * 确认交付（代理人或委托人）。
 */
export function confirmDelivery(
  taskId: number,
  by: "acceptor" | "publisher",
): AcceptResult {
  const ops = readOps();
  const key = String(taskId);
  const acc = ops.acceptances[key];
  if (!acc) return { ok: false, error: "尚未接单，无法确认" };

  const next: LiveAcceptance = { ...acc };
  if (by === "acceptor") next.acceptorConfirmedAt = nowStamp();
  else next.publisherConfirmedAt = nowStamp();

  /* 双方都确认 → 任务完成 */
  if (next.acceptorConfirmedAt && next.publisherConfirmedAt) {
    next.endedAt = next.publisherConfirmedAt || next.acceptorConfirmedAt;
    next.endType = "COMPLETED";
    next.endReason = "双方确认完成";
  }

  writeOps({
    ...ops,
    acceptances: { ...ops.acceptances, [key]: next },
  });

  return { ok: true, acceptance: next };
}

/**
 * 管理员处理申诉。
 */
export function decideAppeal(
  appealId: number,
  status: "APPROVED" | "REJECTED" | "PENDING_COMPENSATION",
  resolution: string,
  reviewerId: string,
): LiveAppealDecision {
  const ops = readOps();
  const decision: LiveAppealDecision = {
    appealId,
    status,
    resolution,
    reviewerId,
    reviewedAt: nowStamp(),
  };
  writeOps({
    ...ops,
    appeals: { ...ops.appeals, [String(appealId)]: decision },
  });
  return decision;
}

/** 清空所有现场操作（演示重置） */
export function resetOps(): void {
  writeOps(EMPTY);
}

/* ---------- React Hook ---------- */

function subscribeOps(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(OP_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(OP_EVENT, cb);
  };
}

function getOpsSnapshot(): LiveOps {
  return readOps();
}

function getServerOpsSnapshot(): LiveOps {
  return EMPTY;
}

/**
 * 现场操作状态 Hook。
 */
export function useLiveOps() {
  const ops = useSyncExternalStore(subscribeOps, getOpsSnapshot, getServerOpsSnapshot);

  const acceptanceOf = useCallback(
    (taskId: number) => ops.acceptances[String(taskId)] ?? null,
    [ops],
  );

  const appealDecisionOf = useCallback(
    (appealId: number) => ops.appeals[String(appealId)] ?? null,
    [ops],
  );

  return { ops, acceptanceOf, appealDecisionOf };
}
