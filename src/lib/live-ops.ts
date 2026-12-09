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

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  ACCEPTANCES,
  TASKS,
  CREDITS,
  CREDIT_BASE_SCORE,
  REVIEWS,
  REVIEW_CREDIT_DELTA,
  getStudent,
  parseStamp,
  type Acceptance,
  type EndType,
  type Rating,
} from "@/lib/campus";
import { pushNotification, noteCreditScore } from "@/lib/notifications";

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
  status: "APPROVED" | "REJECTED" | "PENDING_COMPENSATION" | "REPLIED";
  resolution: string;
  reviewerId: string;
  reviewedAt: string;
}

/** 用户新提交的申诉（尚未被管理员处理） */
export interface LiveAppeal {
  id: number;
  appellantId: string;
  targetTransactionId: number | null;
  targetCreditId: number | null;
  /** 关联的委托 id（可选） */
  taskId: number | null;
  reason: string;
  evidence: string;
  createdAt: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "PENDING_COMPENSATION";
  reviewerId: string;
  resolution: string;
  reviewedAt: string;
}

/** 发布人追加报酬的记录 */
export interface LiveRewardTopUp {
  taskId: number;
  publisherId: string;
  /** 累计追加金额 */
  total: number;
  history: { amount: number; at: string }[];
}

/**
 * 联系方式交换申请。
 * 申请方希望拿到对方的联系方式，对方同意后才解锁。
 */
export interface LiveContactRequest {
  id: number;
  taskId: number;
  /** 发起申请的人 */
  requesterId: string;
  /** 被申请的人（联系方式的归属方） */
  targetId: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  message: string;
  createdAt: string;
  /** 对方同意或拒绝的时间 */
  resolvedAt: string;
}

/**
 * 用户提交的评价。
 *
 * 平台规则：只有发布人可以对接单人评价，每一单只有一次评价机会。
 */
export interface LiveReview {
  id: number;
  taskId: number;
  /** 接单记录 id */
  acceptanceId: number;
  /** 评价人 —— 只能是发布人 */
  reviewerId: string;
  /** 被评价人 —— 接单人 */
  revieweeId: string;
  rating: Rating;
  content: string;
  createdAt: string;
}

/**
 * 管理员调整信誉分的记录。
 * 管理员可以给任何用户加分或减分，这里只记录增量，
 * 最终分 = 数据库快照分 + 所有调整增量。
 */export interface LiveCreditAdjustment {
  id: number;
  studentId: string;
  /** 增量，可正可负 */
  delta: number;
  reason: string;
  operatorId: string;
  createdAt: string;
}

export interface LiveOps {
  /** taskId → 接单记录 */
  acceptances: Record<string, LiveAcceptance>;
  /** appealId → 申诉处理结论 */
  appeals: Record<string, LiveAppealDecision>;
  /** 已接单的 taskId 列表 */
  acceptedTaskIds: number[];
  /** 用户新提交的申诉 */
  submittedAppeals: Record<string, LiveAppeal>;
  /** taskId → 报酬追加记录 */
  topUps: Record<string, LiveRewardTopUp>;
  /** id → 联系方式交换申请 */
  contactRequests: Record<string, LiveContactRequest>;
  /** id → 管理员信誉分调整记录 */
  creditAdjustments: Record<string, LiveCreditAdjustment>;
  /** taskId → 被发布人释放后回到的状态（OPEN 表示重新可接） */
  releasedTasks: Record<string, string>;
  /** studentId → 累计接单报酬（只增不减） */
  earnings: Record<string, number>;
  /** studentId → 因履约产生的信誉分增量（完成 +2 等） */
  creditDeltas: Record<string, number>;
  /** taskId → 因超时被系统自动结束的记录 */
  timeouts: Record<string, { taskId: number; endType: EndType; reason: string; at: string }>;
  /** taskId → 已发过「即将超时」提醒（同一单只提醒一次） */
  deadlineWarned: Record<string, string>;
  /** taskId → 用户提交的评价（taskId 为主键） */
  reviews: Record<string, LiveReview>;
}

const EMPTY: LiveOps = {
  acceptances: {},
  appeals: {},
  acceptedTaskIds: [],
  submittedAppeals: {},
  topUps: {},
  contactRequests: {},
  creditAdjustments: {},
  releasedTasks: {},
  earnings: {},
  creditDeltas: {},
  timeouts: {},
  deadlineWarned: {},
  reviews: {},
};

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
    /* 首次访问：本地没有操作记录，但仍然要走一遍超时结算 */
    cache = { ...EMPTY };
    const seeded = checkDeadlineWarnings(processTimeouts(cache));
    if (seeded !== cache) {
      try {
        window.localStorage.setItem(OP_KEY, JSON.stringify(seeded));
      } catch {
        /* ignore */
      }
      cache = seeded;
      cacheRaw = JSON.stringify(seeded);
    }
    return cache;
  }
  try {
    const parsed = JSON.parse(raw) as LiveOps;
    cache = {
      acceptances: parsed.acceptances ?? {},
      appeals: parsed.appeals ?? {},
      acceptedTaskIds: parsed.acceptedTaskIds ?? [],
      submittedAppeals: parsed.submittedAppeals ?? {},
      topUps: parsed.topUps ?? {},
      contactRequests: parsed.contactRequests ?? {},
      creditAdjustments: parsed.creditAdjustments ?? {},
      releasedTasks: parsed.releasedTasks ?? {},
      earnings: parsed.earnings ?? {},
      creditDeltas: parsed.creditDeltas ?? {},
      timeouts: parsed.timeouts ?? {},
      deadlineWarned: parsed.deadlineWarned ?? {},
      reviews: parsed.reviews ?? {},
    };
  } catch {
    cache = EMPTY;
  }
  /* 读的时候顺手把到期的单自动结算掉 —— 刷新页面即生效 */
  const processed = processTimeouts(cache);
  /* 再顺手检查「即将超时」并提醒双方 */
  const warned = checkDeadlineWarnings(processed);
  /* 结算结果必须落盘，否则每次读取都会重复扣分 */
  if (processed !== cache || warned !== processed) {
    try {
      window.localStorage.setItem(OP_KEY, JSON.stringify(warned));
    } catch {
      /* ignore */
    }
    cache = warned;
    cacheRaw = JSON.stringify(warned);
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

/** 某人显示用的名字 */
function nameOf(studentId?: string | null): string {
  if (!studentId) return "对方";
  return getStudent(studentId)?.name ?? studentId;
}

/**
 * 通知文案里的单号 —— 便于用户在通知里一眼认出是哪一单。
 * 例：CR—002001
 */
function codeOf(taskId: number): string {
  /* 本地演示任务用负数 id 避开数据库自增；展示时取绝对值 */
  return `CR—${String(Math.abs(taskId)).padStart(6, "0")}`;
}

export type AcceptResult =
  | { ok: true; acceptance: LiveAcceptance }
  | { ok: false; error: string };

/**
 * 接下这一单。
 *
 * 单接单锁定：一单至多一个接单人。
 *  - 已被别人接走的单 → 拒绝（返回错误提示）
 *  - 自己已经接过的单 → 返回原记录，不重复创建
 *  - 发布人把自己接单的人释放掉后，这一单重新变成 OPEN，可以再被接走
 */
export function acceptTask(taskId: number, acceptorId: string): AcceptResult {
  const ops = readOps();
  const key = String(taskId);
  const existing = ops.acceptances[key];

  /* 已经有人接了 */
  if (existing) {
    if (existing.acceptorId === acceptorId) {
      return { ok: true, acceptance: existing };
    }
    return { ok: false, error: "这一单已被他人接走，不能重复接单" };
  }

  /* 超过截止时间的委托不再接受接单 */
  const task = TASKS.find((t) => t.id === taskId);
  if (task) {
    const deadline = parseStamp(task.deadline);
    if (deadline && deadline.getTime() <= Date.now()) {
      return { ok: false, error: "这一单已经超过截止时间，无法接单" };
    }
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
    acceptedTaskIds: ops.acceptedTaskIds.includes(taskId)
      ? ops.acceptedTaskIds
      : [...ops.acceptedTaskIds, taskId],
  });

  /* 通知发布人：有人接了你的单 */
  const publisherId = task?.publisherId;
  if (publisherId && publisherId !== acceptorId) {
    pushNotification({
      kind: "TASK_ACCEPTED",
      userId: publisherId,
      taskId,
      title: `${nameOf(acceptorId)} 接了你的委托`,
      body: `${codeOf(taskId)} · ${task?.title ?? ""} —— 已锁定给该接单人。`,
      actorId: acceptorId,
      actorName: nameOf(acceptorId),
    });
  }

  /* 通知接单人本人：接单成功 */
  pushNotification({
    kind: "TASK_ACCEPTED_SELF",
    userId: acceptorId,
    taskId,
    title: "接单成功",
    body: `${codeOf(taskId)} · ${task?.title ?? ""} —— 这一单已锁定给你，请在截止时间前完成并上传凭证。`,
    actorId: acceptorId,
    actorName: nameOf(acceptorId),
  });

  return { ok: true, acceptance };
}

/**
 * 发布人取消接单人的接单（释放接单）。
 * 释放后这一单回到未接单状态，其他人可以重新接。
 * 只有发布人本人可以释放。
 */
export type ReleaseResult =
  | { ok: true; released: LiveAcceptance }
  | { ok: false; error: string };

export function releaseAcceptor(taskId: number, publisherId: string): ReleaseResult {
  const ops = readOps();
  const key = String(taskId);
  const liveAcc = ops.acceptances[key];
  /* 数据库快照里的接单也可能是当前接单人 —— 同样可以释放 */
  const dbAcc = !liveAcc ? ACCEPTANCES.find((a) => a.taskId === taskId && !a.endType) : undefined;

  if (!liveAcc && !dbAcc) return { ok: false, error: "该委托当前没有接单人" };

  /* 必须是发布人本人 */
  const task = TASKS.find((t) => t.id === taskId);
  if (task && task.publisherId !== publisherId) {
    return { ok: false, error: "只有发布人可以取消接单人的接单" };
  }

  const acceptorId = liveAcc?.acceptorId ?? dbAcc!.acceptorId;

  /* 不能取消自己的接单（自己发布的单） */
  if (acceptorId === publisherId) {
    return { ok: false, error: "不能取消自己的接单" };
  }

  writeOps({
    ...ops,
    /* 删除接单记录 → 这一单重新变成 OPEN */
    acceptances: omit(ops.acceptances, key),
    acceptedTaskIds: ops.acceptedTaskIds.filter((id) => id !== taskId),
    releasedTasks: { ...ops.releasedTasks, [key]: publisherId },
  });

  /* 通知接单人：对方取消了你的接单 */
  if (acceptorId !== publisherId) {
    pushNotification({
      kind: "ACCEPTANCE_RELEASED",
      userId: acceptorId,
      taskId,
      title: `${nameOf(publisherId)} 取消了你的接单`,
      body: `${codeOf(taskId)} · ${task?.title ?? ""} —— 这一单已重新放回待接单状态，你不再是接单人。`,
      actorId: publisherId,
      actorName: nameOf(publisherId),
    });
  }

  return { ok: true, released: liveAcc ?? (dbAcc as unknown as LiveAcceptance) };
}

/** 从对象里移除一个 key，返回新对象 */
function omit<T extends Record<string, unknown>>(obj: T, key: string): T {
  const next = { ...obj };
  delete next[key];
  return next;
}

/**
 * 接单人主动退出接单。
 *
 * 规则：接单人主动退出 → 该接单结束，接单人信誉分 −5。
 * 结束后这一单回到待接单状态，其他人可以继续接。
 */
export function withdrawAcceptance(taskId: number, acceptorId: string): AcceptResult {
  const ops = readOps();
  const key = String(taskId);
  const liveAcc = ops.acceptances[key];
  const dbAcc = !liveAcc ? ACCEPTANCES.find((a) => a.taskId === taskId && !a.endType) : undefined;

  if (!liveAcc && !dbAcc) return { ok: false, error: "该委托当前没有接单记录" };
  if ((liveAcc?.acceptorId ?? dbAcc!.acceptorId) !== acceptorId) {
    return { ok: false, error: "只有接单人本人可以退出接单" };
  }
  if (liveAcc?.endType) {
    return { ok: false, error: "这一单已经结束，无法退出" };
  }

  const task = TASKS.find((t) => t.id === taskId);

  const next: LiveAcceptance = {
    ...(liveAcc ?? (dbAcc as unknown as LiveAcceptance)),
    endedAt: nowStamp(),
    endType: "AGENT_WITHDRAW",
    endReason: "接单人主动退出接单",
  };

  const creditDeltas = { ...ops.creditDeltas };
  creditDeltas[acceptorId] = (creditDeltas[acceptorId] ?? 0) - 5;

  writeOps({
    ...ops,
    acceptances: { ...ops.acceptances, [key]: next },
    acceptedTaskIds: ops.acceptedTaskIds.filter((id) => id !== taskId),
    creditDeltas,
  });

  /* 通知接单人：信誉分变动 */
  const score =
    CREDIT_BASE_SCORE + (CREDITS[acceptorId] ?? 0) + (creditDeltas[acceptorId] ?? 0);
  pushNotification({
    kind: "CREDIT_CHANGED",
    userId: acceptorId,
    taskId,
    title: "信誉分 -5",
    body: `${codeOf(taskId)} · 主动退出接单，信誉分变为 ${score} 分。`,
    delta: -5,
    score,
    actorId: acceptorId,
    actorName: nameOf(acceptorId),
  });
  noteCreditScore(acceptorId, score);

  /* 通知发布人：接单人被取消 */
  if (task && task.publisherId && task.publisherId !== acceptorId) {
    pushNotification({
      kind: "ACCEPTANCE_RELEASED",
      userId: task.publisherId,
      taskId,
      title: `${nameOf(acceptorId)} 退出了接单`,
      body: `${codeOf(taskId)} · ${task.title} —— 这一单已重新放回待接单状态。`,
      actorId: acceptorId,
      actorName: nameOf(acceptorId),
    });
  }

  return { ok: true, acceptance: next };
}

/**
 * 发布人取消委托（接单后取消）。
 *
 * 规则：发布人在接单后取消委托 → 发布人信誉分 −5，接单结束。
 * 接单人会收到「委托被取消」的通知。
 */
export function cancelTask(taskId: number, publisherId: string): AcceptResult {
  const ops = readOps();
  const key = String(taskId);
  const liveAcc = ops.acceptances[key];
  const dbAcc = !liveAcc ? ACCEPTANCES.find((a) => a.taskId === taskId && !a.endType) : undefined;
  const acc = liveAcc ?? dbAcc;

  const task = TASKS.find((t) => t.id === taskId);
  if (!task) return { ok: false, error: "委托不存在" };
  if (task.publisherId !== publisherId) {
    return { ok: false, error: "只有发布人可以取消委托" };
  }

  const creditDeltas = { ...ops.creditDeltas };
  creditDeltas[publisherId] = (creditDeltas[publisherId] ?? 0) - 5;

  let next: LiveAcceptance | undefined;
  if (acc && !acc.endType) {
    next = {
      ...acc,
      endedAt: nowStamp(),
      endType: "PUBLISHER_CANCEL",
      endReason: "发布人在接单后取消委托",
    };
  }

  writeOps({
    ...ops,
    acceptances: next ? { ...ops.acceptances, [key]: next } : ops.acceptances,
    acceptedTaskIds: ops.acceptedTaskIds.filter((id) => id !== taskId),
    creditDeltas,
  });

  /* 通知发布人：信誉分变动 */
  const score =
    CREDIT_BASE_SCORE + (CREDITS[publisherId] ?? 0) + (creditDeltas[publisherId] ?? 0);
  pushNotification({
    kind: "CREDIT_CHANGED",
    userId: publisherId,
    taskId,
    title: "信誉分 -5",
    body: `${codeOf(taskId)} · 接单后取消委托，信誉分变为 ${score} 分。`,
    delta: -5,
    score,
    actorId: publisherId,
    actorName: nameOf(publisherId),
  });
  noteCreditScore(publisherId, score);

  /* 通知接单人：委托被取消 */
  if (acc && acc.acceptorId !== publisherId) {
    pushNotification({
      kind: "TASK_CANCELLED",
      userId: acc.acceptorId,
      taskId,
      title: `${nameOf(publisherId)} 取消了委托`,
      body: `${codeOf(taskId)} · ${task.title} —— 发布人取消了这一单，你的接单已结束。`,
      actorId: publisherId,
      actorName: nameOf(publisherId),
    });
  }

  return next
    ? { ok: true, acceptance: next }
    : { ok: false, error: "这一单已经结束，无法取消" };
}

/* ============================================================
   评价
   ------------------------------------------------------------
   平台规则：只有发布人可以对接单人评价，每一单只有一次评价机会。
   评价档位直接联动接单人的信誉分：
     满意 +1 · 一般 0 · 不满意 −3
   ============================================================ */

export type ReviewResult =
  | { ok: true; review: LiveReview; creditDelta: number }
  | { ok: false; error: string };

/**
 * 提交评价。
 *
 * 只有发布人可以评价，且必须满足：
 *   · 这一单已成功完成
 *   · 之前没有评价过
 * 提交后立刻更新接单人的信誉分，并给接单人发一条通知。
 */
export function submitReview(input: {
  taskId: number;
  reviewerId: string;
  rating: Rating;
  content: string;
}): ReviewResult {
  const ops = readOps();
  const { taskId, reviewerId, rating, content } = input;
  const key = String(taskId);

  const task = TASKS.find((t) => t.id === taskId);
  if (!task) return { ok: false, error: "委托不存在" };

  /* 只有发布人可以评价 */
  if (task.publisherId !== reviewerId) {
    return { ok: false, error: "只有发布人可以评价接单人" };
  }

  /* 每一单只能评价一次 */
  if (ops.reviews[key]) {
    return { ok: false, error: "这一单已经评价过了" };
  }

  /* 必须已成功完成 */
  const liveAcc = ops.acceptances[key];
  const dbAcc = !liveAcc ? ACCEPTANCES.find((a) => a.taskId === taskId) : undefined;
  const acc = liveAcc ?? dbAcc;
  if (!acc) return { ok: false, error: "这一单还没有接单记录，无法评价" };

  const endType = liveAcc
    ? (liveAcc.endType as EndType | "")
    : ((dbAcc?.endType as EndType | "") ?? "");
  if (endType !== "COMPLETED") {
    return { ok: false, error: "只有成功完成的委托才能评价" };
  }

  const acceptorId = liveAcc?.acceptorId ?? dbAcc!.acceptorId;

  /* 不能给自己评价 */
  if (acceptorId === reviewerId) {
    return { ok: false, error: "不能评价自己的接单" };
  }

  const review: LiveReview = {
    id: -(Date.now() % 1000000),
    taskId,
    acceptanceId: acc.id,
    reviewerId,
    revieweeId: acceptorId,
    rating,
    content: content.trim(),
    createdAt: nowStamp(),
  };

  const delta = REVIEW_CREDIT_DELTA[rating];
  const creditDeltas = { ...ops.creditDeltas };
  if (delta !== 0) {
    creditDeltas[acceptorId] = (creditDeltas[acceptorId] ?? 0) + delta;
  }

  writeOps({
    ...ops,
    reviews: { ...ops.reviews, [key]: review },
    creditDeltas,
  });

  /* 通知接单人：收到评价 */
  pushNotification({
    kind: "REVIEW_RECEIVED",
    userId: acceptorId,
    taskId,
    title: `收到一条评价 · ${rating === "GOOD" ? "满意" : rating === "NEUTRAL" ? "一般" : "不满意"}`,
    body: `${codeOf(taskId)} · ${task.title} —— ${nameOf(reviewerId)} 给你的评价：${review.content || "（未填写文字）"}`,
    actorId: reviewerId,
    actorName: nameOf(reviewerId),
  });

  /* 通知接单人：信誉分变动 */
  if (delta !== 0) {
    const score =
      CREDIT_BASE_SCORE + (CREDITS[acceptorId] ?? 0) + (creditDeltas[acceptorId] ?? 0);
    pushNotification({
      kind: "CREDIT_CHANGED",
      userId: acceptorId,
      taskId,
      title: `信誉分 ${delta > 0 ? "+" : ""}${delta}`,
      body: `${codeOf(taskId)} · 收到${rating === "GOOD" ? "满意" : rating === "NEUTRAL" ? "一般" : "不满意"}评价，信誉分变为 ${score} 分。`,
      delta,
      score,
      actorId: reviewerId,
      actorName: nameOf(reviewerId),
    });
    noteCreditScore(acceptorId, score);
  }

  return { ok: true, review, creditDelta: delta };
}

/**
 * 上传交接凭证。
 *
 * photo 可以是真实的图片（data URL，来自手机相册 / 相机 / 电脑选图），
 * 也允许不传 —— 不传时使用占位图，方便纯演示流程走通。
 */
export function uploadEvidence(
  taskId: number,
  stage: "PICKUP" | "DELIVERY",
  photo?: { dataUrl?: string; name?: string },
): AcceptResult {
  const ops = readOps();
  const key = String(taskId);
  const liveAcc = ops.acceptances[key];
  /* 数据库快照里的接单也要能上传凭证 —— 存进 ops 覆盖它 */
  const dbAcc = !liveAcc ? ACCEPTANCES.find((a) => a.taskId === taskId && !a.endType) : undefined;
  if (!liveAcc && !dbAcc) return { ok: false, error: "尚未接单，无法上传凭证" };
  const acc = liveAcc ?? (dbAcc as unknown as LiveAcceptance);

  const next: LiveAcceptance = {
    ...acc,
    evidence: [
      ...acc.evidence,
      {
        stage,
        path: photo?.dataUrl ?? `uploads/evidence_${taskId}_${stage.toLowerCase()}.svg`,
        caption:
          stage === "PICKUP"
            ? photo?.name
              ? `取物凭证 · ${photo.name}`
              : "取物凭证"
            : photo?.name
              ? `送达凭证 · ${photo.name}`
              : "送达凭证",
      },
    ],
    pickedUpAt: stage === "PICKUP" && !acc.pickedUpAt ? nowStamp() : acc.pickedUpAt,
  };

  writeOps({
    ...ops,
    acceptances: { ...ops.acceptances, [key]: next },
  });

  /* 通知发布人：接单人已上传凭证 */
  const task = TASKS.find((t) => t.id === taskId);
  const publisherId = task?.publisherId;
  if (publisherId && publisherId !== acc.acceptorId) {
    pushNotification({
      kind: "EVIDENCE_UPLOADED",
      userId: publisherId,
      taskId,
      title:
        stage === "PICKUP"
          ? `${nameOf(acc.acceptorId)} 已取物`
          : `${nameOf(acc.acceptorId)} 已送达`,
      body:
        stage === "PICKUP"
          ? `${codeOf(taskId)} · ${task?.title ?? ""} —— 接单人已取到物品并上传凭证。`
          : `${codeOf(taskId)} · ${task?.title ?? ""} —— 接单人已送达并上传凭证，等待你确认收到。`,
      actorId: acc.acceptorId,
      actorName: nameOf(acc.acceptorId),
    });
  }

  return { ok: true, acceptance: next };
}

/**
 * 确认交付。
 *
 * by = "acceptor" —— 接单人确认已送达
 * by = "publisher" —— 发布人确认已收到（收款确认）
 *
 * 只有双方都确认过，这一单才算完成：
 * 此时接单人的累计接单报酬 +N，信誉分 +2。
 */
export function confirmDelivery(
  taskId: number,
  by: "acceptor" | "publisher",
): AcceptResult {
  const ops = readOps();
  const key = String(taskId);
  const liveAcc = ops.acceptances[key];
  /* 数据库快照里的接单也要能确认 —— 确认结果存进 ops */
  const dbAcc = !liveAcc ? ACCEPTANCES.find((a) => a.taskId === taskId && !a.endType) : undefined;
  if (!liveAcc && !dbAcc) return { ok: false, error: "尚未接单，无法确认" };
  const acc = liveAcc ?? (dbAcc as unknown as LiveAcceptance);

  const next: LiveAcceptance = { ...acc };
  if (by === "acceptor") next.acceptorConfirmedAt = nowStamp();
  else next.publisherConfirmedAt = nowStamp();

  /* 双方都确认 → 任务完成 */
  if (next.acceptorConfirmedAt && next.publisherConfirmedAt) {
    next.endedAt = next.publisherConfirmedAt || next.acceptorConfirmedAt;
    next.endType = "COMPLETED";
    next.endReason = "双方确认完成";
  }

  const earnings = { ...ops.earnings };
  const creditDeltas = { ...ops.creditDeltas };

  /* 首次完成 → 累计接单报酬 +N，信誉分 +2 */
  let creditDelta = 0;
  if (next.endType === "COMPLETED" && !acc.endedAt) {
    const task = TASKS.find((t) => t.id === taskId);
    const topUp = ops.topUps[key];
    const amount = (task?.reward ?? 0) + (topUp?.total ?? 0);
    earnings[next.acceptorId] = (earnings[next.acceptorId] ?? 0) + amount;
    creditDeltas[next.acceptorId] = (creditDeltas[next.acceptorId] ?? 0) + 2;
    creditDelta = 2;
  }

  writeOps({
    ...ops,
    acceptances: { ...ops.acceptances, [key]: next },
    earnings,
    creditDeltas,
  });

  /* 通知对方：确认动作 */
  const task = TASKS.find((t) => t.id === taskId);
  const peerId = by === "acceptor" ? task?.publisherId : acc.acceptorId;
  if (peerId) {
    pushNotification({
      kind: "ORDER_EVENT",
      userId: peerId,
      taskId,
      title:
        by === "acceptor"
          ? `${nameOf(acc.acceptorId)} 已确认送达`
          : `${nameOf(task?.publisherId)} 已确认收到`,
      body:
        by === "acceptor"
          ? `${codeOf(taskId)} · 等待你确认收款。`
          : `${codeOf(taskId)} · 这一单已完成，报酬与信誉分已更新。`,
      actorId: by === "acceptor" ? acc.acceptorId : task?.publisherId,
      actorName: nameOf(by === "acceptor" ? acc.acceptorId : task?.publisherId),
    });
  }

  /* 双方都确认 → 订单成功完成，双方各得一条完成通知 */
  const bothConfirmed = !!next.acceptorConfirmedAt && !!next.publisherConfirmedAt;
  if (bothConfirmed) {
    pushNotification({
      kind: "TASK_COMPLETED",
      userId: task?.publisherId ?? acc.acceptorId,
      taskId,
      title: "订单已完成",
      body: `${codeOf(taskId)} · ${task?.title ?? ""} —— 双方已确认交接完成。`,
      actorId: task?.publisherId,
      actorName: nameOf(task?.publisherId),
    });
    pushNotification({
      kind: "TASK_COMPLETED",
      userId: acc.acceptorId,
      taskId,
      title: "订单已完成",
      body: `${codeOf(taskId)} · ${task?.title ?? ""} —— 双方已确认交接完成，报酬请与对方线下结算。`,
      actorId: task?.publisherId,
      actorName: nameOf(task?.publisherId),
    });
  }

  /* 通知接单人：信誉分变动 */
  if (creditDelta !== 0) {
    const score =
      CREDIT_BASE_SCORE + (CREDITS[acc.acceptorId] ?? 0) + (creditDeltas[acc.acceptorId] ?? 0);
    pushNotification({
      kind: "CREDIT_CHANGED",
      userId: acc.acceptorId,
      taskId,
      title: `信誉分 +${creditDelta}`,
      body: `${codeOf(taskId)} · 委托完成，信誉分变为 ${score} 分。`,
      delta: creditDelta,
      score,
      actorId: task?.publisherId,
      actorName: nameOf(task?.publisherId),
    });
    /* 记下当前分数，避免侦测逻辑重复提醒 */
    noteCreditScore(acc.acceptorId, score);
  }

  return { ok: true, acceptance: next };
}

/**
 * 超时自动处理。
 *
 * 平台规则：
 * · 已过截止时间、有人接单但没完成 → 该接单按 TIMEOUT 结束，接单人 −5 分
 * · 已过截止时间、没人接单 → 该委托按超时未接单结束（不影响任何人信誉分）
 *
 * 这个函数在读取数据时调用，把到期的单自动落到终态，
 * 所以刷新页面、切换界面都会自动生效。
 *
 * 需要同时处理两类接单：
 *   1. 本次演示中新建的接单（ops.acceptances）—— 直接改写终态
 *   2. 数据库快照里的接单（ACCEPTANCES）—— 只读，不能改写，
 *      所以把「超时结论」记进 ops.timeouts，用它来保证 −5 分只扣一次
 */
export function processTimeouts(ops: LiveOps): LiveOps {
  const now = Date.now();
  const acceptances = { ...ops.acceptances };
  const creditDeltas = { ...ops.creditDeltas };
  const timeouts = { ...ops.timeouts };
  let changed = false;

  /* 超时扣分涉及的用户 —— 写盘之后统一发通知 */
  const timeoutPenalties: { studentId: string; taskId: number }[] = [];
  /* 超时结束要通知到的人（接单人 + 发布人）—— 写盘之后统一发通知 */
  const timeoutNotices: {
    userId: string;
    taskId: number;
    title: string;
    body: string;
  }[] = [];

  /* ---------- 1. 本次演示中新建的接单 ---------- */
  for (const key of Object.keys(acceptances)) {
    const acc = acceptances[key];
    /* 已结束的接单不再处理 */
    if (acc.endType) continue;

    const task = TASKS.find((t) => t.id === acc.taskId);
    if (!task) continue;
    const deadline = parseStamp(task.deadline);
    if (!deadline || deadline.getTime() > now) continue;

    /* 已确认取物的单：过截止时间仍可继续送达 / 确认收货，不自动结束 */
    if (acc.pickedUpAt) continue;

    /* 双方都已确认，但还没落到终态 —— 补记完成 */
    if (acc.acceptorConfirmedAt && acc.publisherConfirmedAt) {
      acceptances[key] = {
        ...acc,
        endedAt: acc.publisherConfirmedAt || acc.acceptorConfirmedAt,
        endType: "COMPLETED",
        endReason: "双方确认完成",
      };
      timeouts[key] = {
        taskId: acc.taskId,
        endType: "COMPLETED",
        reason: "双方确认完成",
        at: nowStamp(),
      };
      changed = true;
      continue;
    }

    /* 超时未完成 → 接单按超时结束 */
    acceptances[key] = {
      ...acc,
      endedAt: nowStamp(),
      endType: "TIMEOUT",
      endReason: "超过截止时间未完成，系统自动判定超时",
    };
    timeouts[key] = {
      taskId: acc.taskId,
      endType: "TIMEOUT",
      reason: "超过截止时间未完成，系统自动判定超时",
      at: nowStamp(),
    };
    creditDeltas[acc.acceptorId] = (creditDeltas[acc.acceptorId] ?? 0) - 5;
    timeoutPenalties.push({ studentId: acc.acceptorId, taskId: acc.taskId });
    timeoutNotices.push({
      userId: acc.acceptorId,
      taskId: acc.taskId,
      title: "订单超时未完成",
      body: `${codeOf(acc.taskId)} · ${task.title} —— 超过截止时间未完成，这一单已自动结束。`,
    });
    if (task.publisherId && task.publisherId !== acc.acceptorId) {
      timeoutNotices.push({
        userId: task.publisherId,
        taskId: acc.taskId,
        title: "接单已超时结束",
        body: `${codeOf(acc.taskId)} · ${task.title} —— 接单人超过截止时间未完成，这一单已自动结束。`,
      });
    }
    changed = true;
  }

  /* ---------- 2. 数据库快照里还没结束的接单 ---------- */
  for (const acc of ACCEPTANCES) {
    /* 已有终态的不处理 */
    if (acc.endType) continue;
    /* 已经判过超时的不重复扣分 */
    if (timeouts[String(acc.taskId)]) continue;

    const task = TASKS.find((t) => t.id === acc.taskId);
    if (!task) continue;
    const deadline = parseStamp(task.deadline);
    if (!deadline || deadline.getTime() > now) continue;

    /* 已确认取物的单：过截止时间仍可继续送达 / 确认收货，不自动结束 */
    if (acc.pickedUpAt) continue;

    /* 双方都已确认 → 视为完成 */
    const completed = !!acc.acceptorConfirmedAt && !!acc.publisherConfirmedAt;
    timeouts[String(acc.taskId)] = {
      taskId: acc.taskId,
      endType: completed ? "COMPLETED" : "TIMEOUT",
      reason: completed
        ? "双方确认完成"
        : "超过截止时间未完成，系统自动判定超时",
      at: nowStamp(),
    };
    if (!completed) {
      /* 超时未完成 → 接单人 −5 分 */
      creditDeltas[acc.acceptorId] = (creditDeltas[acc.acceptorId] ?? 0) - 5;
      timeoutPenalties.push({ studentId: acc.acceptorId, taskId: acc.taskId });
      timeoutNotices.push({
        userId: acc.acceptorId,
        taskId: acc.taskId,
        title: "订单超时未完成",
        body: `${codeOf(acc.taskId)} · ${task.title} —— 超过截止时间未完成，这一单已自动结束。`,
      });
      if (task.publisherId && task.publisherId !== acc.acceptorId) {
        timeoutNotices.push({
          userId: task.publisherId,
          taskId: acc.taskId,
          title: "接单已超时结束",
          body: `${codeOf(acc.taskId)} · ${task.title} —— 接单人超过截止时间未完成，这一单已自动结束。`,
        });
      }
    }
    changed = true;
  }

  if (!changed) return ops;
  const next = { ...ops, acceptances, creditDeltas, timeouts };

  /* 超时结束 → 通知接单人与发布人 */
  if (timeoutNotices.length > 0) {
    const notices = timeoutNotices.slice();
    setTimeout(() => {
      for (const nt of notices) {
        pushNotification({
          kind: "TASK_TIMEOUT",
          userId: nt.userId,
          taskId: nt.taskId,
          title: nt.title,
          body: nt.body,
        });
      }
    }, 0);
  }

  /* 超时扣分 → 通知接单人
     注意：processTimeouts 是在读取数据的过程中调用的（渲染期），
     直接写 localStorage 会在渲染中触发订阅者更新。
     所以推迟到下一个事件循环再发通知，避免在渲染期产生副作用。 */
  if (timeoutPenalties.length > 0) {
    const penalties = timeoutPenalties.slice();
    setTimeout(() => {
      for (const p of penalties) {
        const score =
          CREDIT_BASE_SCORE + (CREDITS[p.studentId] ?? 0) + (next.creditDeltas[p.studentId] ?? 0);
        pushNotification({
          kind: "CREDIT_CHANGED",
          userId: p.studentId,
          taskId: p.taskId,
          title: "信誉分 -5",
          body: `${codeOf(p.taskId)} · 超过截止时间未完成，信誉分变为 ${score} 分。`,
          delta: -5,
          score,
          actorName: nameOf(p.studentId),
        });
        noteCreditScore(p.studentId, score);
      }
    }, 0);
  }

  return next;
}

/**
 * 截止时间临近提醒。
 *
 * 距离截止时间不足 30 分钟、还没结束的单 → 给接单人与发布人各发一条提醒。
 * 同一单只提醒一次（记在 ops.deadlineWarned 里），避免反复打扰。
 *
 * 与 processTimeouts 一样是「读取即判定」，
 * 所以发通知要推迟到下一个事件循环，避免在渲染期写 localStorage。
 */
export function checkDeadlineWarnings(ops: LiveOps): LiveOps {
  const now = Date.now();
  const WARN_MS = 30 * 60 * 1000;
  const warned = { ...ops.deadlineWarned };
  const notices: { userId: string; taskId: number; title: string; body: string }[] = [];
  let changed = false;

  /* 需要检查的单 —— 演示中的接单 + 数据库快照里还在进行中的单 */
  const candidates: { taskId: number; acceptorId: string; publisherId: string }[] = [];

  for (const acc of Object.values(ops.acceptances)) {
    if (acc.endType) continue;
    const task = TASKS.find((t) => t.id === acc.taskId);
    if (!task) continue;
    candidates.push({
      taskId: acc.taskId,
      acceptorId: acc.acceptorId,
      publisherId: task.publisherId,
    });
  }

  for (const acc of ACCEPTANCES) {
    if (acc.endType) continue;
    const task = TASKS.find((t) => t.id === acc.taskId);
    if (!task) continue;
    /* 已经判过超时的不再提醒 */
    if (ops.timeouts[String(acc.taskId)]) continue;
    candidates.push({
      taskId: acc.taskId,
      acceptorId: acc.acceptorId,
      publisherId: task.publisherId,
    });
  }

  for (const c of candidates) {
    const key = String(c.taskId);
    if (warned[key]) continue;

    const task = TASKS.find((t) => t.id === c.taskId);
    if (!task) continue;
    const deadline = parseStamp(task.deadline);
    if (!deadline) continue;

    const left = deadline.getTime() - now;
    /* 已经超时 —— 交给 processTimeouts 处理，这里不再提醒 */
    if (left <= 0) continue;
    /* 还早 —— 不提醒 */
    if (left > WARN_MS) continue;

    warned[key] = nowStamp();
    changed = true;

    const mins = Math.max(1, Math.round(left / 60000));
    const when = `距截止时间还有约 ${mins} 分钟`;

    if (c.acceptorId) {
      notices.push({
        userId: c.acceptorId,
        taskId: c.taskId,
        title: "订单即将超时",
        body: `${codeOf(c.taskId)} · ${task.title} —— ${when}，请尽快完成并上传凭证。`,
      });
    }
    if (c.publisherId && c.publisherId !== c.acceptorId) {
      notices.push({
        userId: c.publisherId,
        taskId: c.taskId,
        title: "接单即将超时",
        body: `${codeOf(c.taskId)} · ${task.title} —— ${when}，接单人尚未完成交付。`,
      });
    }
  }

  if (!changed) return ops;
  const next = { ...ops, deadlineWarned: warned };

  if (notices.length > 0) {
    const list = notices.slice();
    setTimeout(() => {
      for (const nt of list) {
        pushNotification({
          kind: "DEADLINE_NEAR",
          userId: nt.userId,
          taskId: nt.taskId,
          title: nt.title,
          body: nt.body,
        });
      }
    }, 0);
  }

  return next;
}
export function decideAppeal(
  appealId: number,
  status: "APPROVED" | "REJECTED" | "PENDING_COMPENSATION" | "REPLIED",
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
  /* 通知申诉人：管理员已给出处理结论 */
  const submitted = ops.submittedAppeals[String(appealId)];
  if (submitted && resolution.trim()) {
    pushNotification({
      kind: "APPEAL_DECIDED",
      userId: submitted.appellantId,
      taskId: submitted.taskId ?? null,
      title:
        status === "APPROVED"
          ? "申诉已有回复 · 申诉成立"
          : status === "REJECTED"
            ? "申诉已有回复 · 申诉不成立"
            : "申诉已有回复 · 管理员已回复",
      body: resolution.trim(),
      actorId: reviewerId,
      actorName: nameOf(reviewerId),
    });
  }
  return decision;
}

/**
 * 提交一条申诉。
 * 管理员与普通用户都可以提交 —— 提交后进入待审队列，由管理员核实处理。
 */
export function submitAppeal(input: {
  appellantId: string;
  reason: string;
  evidence: string;
  taskId?: number | null;
  targetTransactionId?: number | null;
  targetCreditId?: number | null;
}): LiveAppeal {
  const ops = readOps();

  /* 本地 id 用负数，避免与数据库自增 id 冲突 */
  const id = -(Date.now() % 1000000);

  const appeal: LiveAppeal = {
    id,
    appellantId: input.appellantId,
    targetTransactionId: input.targetTransactionId ?? null,
    targetCreditId: input.targetCreditId ?? null,
    taskId: input.taskId ?? null,
    reason: input.reason.trim() || "对处理结果提出异议",
    evidence: input.evidence.trim(),
    createdAt: nowStamp(),
    status: "PENDING",
    reviewerId: "",
    resolution: "",
    reviewedAt: "",
  };

  writeOps({
    ...ops,
    submittedAppeals: { ...ops.submittedAppeals, [String(id)]: appeal },
  });

  return appeal;
}

/**
 * 发布人给已发布的委托追加报酬。
 * 规则：接单之前可以追加；接单之后金额已锁定，不能再改。
 */
export type TopUpResult =
  | { ok: true; topUp: LiveRewardTopUp }
  | { ok: false; error: string };

export function topUpReward(
  taskId: number,
  publisherId: string,
  amount: number,
  accepted = false,
): TopUpResult {
  const ops = readOps();
  const key = String(taskId);

  /* 已接单的委托金额已锁定 */
  const acc = ops.acceptances[key];
  if (acc || accepted) {
    return { ok: false, error: "该委托已被接单，报酬已锁定，无法追加" };
  }

  const prev = ops.topUps[key];
  const total = (prev?.total ?? 0) + amount;

  const topUp: LiveRewardTopUp = {
    taskId,
    publisherId,
    total,
    history: [...(prev?.history ?? []), { amount, at: nowStamp() }],
  };

  writeOps({
    ...ops,
    topUps: { ...ops.topUps, [key]: topUp },
  });

  return { ok: true, topUp };
}

/* ============================================================
   联系方式交换
   ============================================================ */

export type ContactResult =
  | { ok: true; request: LiveContactRequest }
  | { ok: false; error: string };

/**
 * 申请获取对方的联系方式。
 * 申请之后对方会看到一条待处理请求，同意后才解锁。
 */
export function requestContact(
  taskId: number,
  requesterId: string,
  targetId: string,
  message = "",
): ContactResult {
  const ops = readOps();

  if (requesterId === targetId) {
    return { ok: false, error: "不能向自己申请联系方式" };
  }

  /* 同一对用户在同一个单上已经有申请了，就不再重复创建 */
  const dup = Object.values(ops.contactRequests).find(
    (r) =>
      r.taskId === taskId &&
      r.requesterId === requesterId &&
      r.targetId === targetId &&
      r.status !== "REJECTED",
  );
  if (dup) return { ok: true, request: dup };

  const request: LiveContactRequest = {
    id: -(Date.now() % 1000000),
    taskId,
    requesterId,
    targetId,
    status: "PENDING",
    message: message.trim(),
    createdAt: nowStamp(),
    resolvedAt: "",
  };

  writeOps({
    ...ops,
    contactRequests: { ...ops.contactRequests, [String(request.id)]: request },
  });

  /* 通知被申请方：有新的联系方式申请要处理 */
  pushNotification({
    kind: "CONTACT_REQUEST",
    userId: targetId,
    taskId,
    title: `${nameOf(requesterId)} 申请获取你的联系方式`,
    body: `${codeOf(taskId)} · ${nameOf(requesterId)} 想与你联系，请到该委托详情页同意或拒绝。`,
    actorId: requesterId,
    actorName: nameOf(requesterId),
  });

  return { ok: true, request };
}

/** 对方同意 / 拒绝联系方式申请 */
export function resolveContactRequest(
  requestId: number,
  status: "APPROVED" | "REJECTED",
  byUserId: string,
): ContactResult {
  const ops = readOps();
  const req = ops.contactRequests[String(requestId)];
  if (!req) return { ok: false, error: "申请不存在" };
  if (req.targetId !== byUserId) {
    return { ok: false, error: "只有被申请人可以处理这条申请" };
  }
  if (req.status !== "PENDING") {
    return { ok: false, error: "该申请已经处理过了" };
  }

  const next: LiveContactRequest = {
    ...req,
    status,
    resolvedAt: nowStamp(),
  };

  writeOps({
    ...ops,
    contactRequests: { ...ops.contactRequests, [String(requestId)]: next },
  });

  /* 通知申请方：对方已经给出答复 */
  pushNotification({
    kind: status === "APPROVED" ? "CONTACT_APPROVED" : "CONTACT_REJECTED",
    userId: req.requesterId,
    taskId: req.taskId,
    title:
      status === "APPROVED"
        ? `${nameOf(req.targetId)} 同意交换联系方式`
        : `${nameOf(req.targetId)} 拒绝了联系方式申请`,
    body:
      status === "APPROVED"
        ? `${codeOf(req.taskId)} · 现在可以看到对方的联系方式了。`
        : `${codeOf(req.taskId)} · 对方暂不同意交换联系方式，你可以到订单页重新申请。`,
    actorId: req.targetId,
    actorName: nameOf(req.targetId),
  });

  return { ok: true, request: next };
}

/* ============================================================
   管理员调整信誉分
   ============================================================ */

export type CreditAdjustResult =
  | { ok: true; adjustment: LiveCreditAdjustment }
  | { ok: false; error: string };

/**
 * 管理员给某个用户加减信誉分。
 * 只记录增量，最终分 = 数据库快照分 + 所有增量。
 */
export function adjustCredit(
  studentId: string,
  delta: number,
  reason: string,
  operatorId: string,
): CreditAdjustResult {
  const ops = readOps();

  if (!studentId) return { ok: false, error: "请选择用户" };
  if (!Number.isFinite(delta) || delta === 0) {
    return { ok: false, error: "调整数值不能为 0" };
  }
  if (Math.abs(delta) > 100) {
    return { ok: false, error: "单次调整幅度不能超过 100 分" };
  }
  if (!reason.trim()) {
    return { ok: false, error: "请填写调整理由" };
  }

  const adjustment: LiveCreditAdjustment = {
    id: -(Date.now() % 1000000),
    studentId,
    delta: Math.round(delta),
    reason: reason.trim(),
    operatorId,
    createdAt: nowStamp(),
  };

  writeOps({
    ...ops,
    creditAdjustments: {
      ...ops.creditAdjustments,
      [String(adjustment.id)]: adjustment,
    },
  });

  /* 通知被调整的人：信誉分变动 */
  const prevScore =
    CREDIT_BASE_SCORE +
    (CREDITS[studentId] ?? 0) +
    (ops.creditDeltas[studentId] ?? 0) +
    Object.values(ops.creditAdjustments)
      .filter((a) => a.studentId === studentId)
      .reduce((sum, a) => sum + a.delta, 0);
  const newScore = prevScore + adjustment.delta;

  pushNotification({
    kind: "CREDIT_CHANGED",
    userId: studentId,
    taskId: null,
    title: `信誉分 ${adjustment.delta > 0 ? "+" : ""}${adjustment.delta}`,
    body: `管理员调整了你的信誉分，当前 ${newScore} 分。理由：${adjustment.reason}`,
    delta: adjustment.delta,
    score: newScore,
    actorId: operatorId,
    actorName: nameOf(operatorId),
  });
  noteCreditScore(studentId, newScore);

  return { ok: true, adjustment };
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

  /**
   * 某个委托的「当前接单记录」。
   *
   * 数据库快照里的接单是只读的，只有当发布人没有释放过这一单、
   * 现场操作里也没有覆盖它时，它才算有效。
   * 发布人释放之后，这一单要重新变回「未接单」。
   */
  const currentAcceptanceOf = useCallback(
    (taskId: number) => {
      const live = ops.acceptances[String(taskId)];
      if (live) return live;
      /* 已被发布人释放 → 这一单不再有接单人 */
      if (ops.releasedTasks[String(taskId)]) return null;
      /* 数据库快照里的接单（无论是否已结束 —— 结束原因由 effectiveEndTypeOf 合并） */
      const db = ACCEPTANCES.find((a) => a.taskId === taskId);
      return db ?? null;
    },
    [ops],
  );

  /**
   * 某个委托的接单记录。
   *
   * 优先用现场操作里的记录（最新），否则回退到数据库快照里的接单。
   *
   * 注意：这里刻意不排除「已结束」的接单 —— 已经完成 / 撤回 / 超时 / 取消的
   * 接单同样要能看到，否则「我的订单 · 已完成」里会空空如也。
   * 是否「当前仍锁定这一单」由调用方用 endType 判断。
   */
  const acceptanceOf = useCallback(
    (taskId: number) =>
      ops.acceptances[String(taskId)] ?? ACCEPTANCES.find((a) => a.taskId === taskId) ?? null,
    [ops],
  );

  /**
   * 某个用户主码接过的全部单 —— 数据库快照 + 本次演示中新增的接单。
   * 管理员与普通学生走同一套逻辑。
   */
  const acceptancesOfStudent = useCallback(
    (studentId: string) => {
      const db = ACCEPTANCES.filter((a) => a.acceptorId === studentId);
      const live = Object.values(ops.acceptances)
        .filter((a) => a.acceptorId === studentId)
        .map(
          (a): Acceptance => ({
            id: a.id,
            taskId: a.taskId,
            acceptorId: a.acceptorId,
            acceptedAt: a.acceptedAt,
            pickedUpAt: a.pickedUpAt,
            acceptorConfirmedAt: a.acceptorConfirmedAt,
            publisherConfirmedAt: a.publisherConfirmedAt,
            endedAt: a.endedAt,
            endType: a.endType,
            endReason: a.endReason,
            evidence: a.evidence.map((e) => ({
              stage: e.stage,
              path: e.path,
              caption: e.caption,
            })),
          }),
        );
      return [...db, ...live];
    },
    [ops],
  );

  const appealDecisionOf = useCallback(
    (appealId: number) => ops.appeals[String(appealId)] ?? null,
    [ops],
  );

  const submittedAppeals = useMemo(
    () => Object.values(ops.submittedAppeals).sort((a, b) => b.id - a.id),
    [ops],
  );

  const topUpOf = useCallback(
    (taskId: number) => ops.topUps[String(taskId)] ?? null,
    [ops],
  );

  /**
   * 某个单上我发起的联系方式申请。
   * 被拒绝的申请也要返回 —— 前端要显示「对方已拒绝」，
   * 让用户知道发生了什么，而不是默默变回申请按钮。
   */
  const contactRequestOf = useCallback(
    (taskId: number, requesterId: string, targetId: string) =>
      Object.values(ops.contactRequests).find(
        (r) =>
          r.taskId === taskId &&
          r.requesterId === requesterId &&
          r.targetId === targetId,
      ) ?? null,
    [ops],
  );

  /** 某个单上发给「我」的联系方式申请（我需要处理的） */
  const incomingContactRequests = useCallback(
    (targetId: string) =>
      Object.values(ops.contactRequests).filter(
        (r) => r.targetId === targetId && r.status === "PENDING",
      ),
    [ops],
  );

  /** 某人的信誉分调整记录 */
  const creditAdjustmentsOf = useCallback(
    (studentId: string) =>
      Object.values(ops.creditAdjustments)
        .filter((a) => a.studentId === studentId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [ops],
  );

  /** 某人是否被释放过接单（用于把该单重新显示为未接单） */
  const isReleased = useCallback(
    (taskId: number) => !!ops.releasedTasks[String(taskId)],
    [ops],
  );

  /** 某人的累计接单报酬（本次演示中新增的部分） */
  const earningsDeltaOf = useCallback(
    (studentId: string) => ops.earnings[studentId] ?? 0,
    [ops],
  );

  /**
   * 某人的信誉分增量合计（本次演示中因履约产生的部分）。
   * 管理员手动加减分走 creditAdjustments，两部分相加才是最终分。
   */
  const creditDeltaOf = useCallback(
    (studentId: string) =>
      (ops.creditDeltas[studentId] ?? 0) +
      Object.values(ops.creditAdjustments)
        .filter((a) => a.studentId === studentId)
        .reduce((sum, a) => sum + a.delta, 0),
    [ops],
  );

  /** 某人的最终信誉分 = 基线 100 + 快照流水 + 履约增量 + 管理员调整 */
  const scoreOf = useCallback(
    (studentId: string) => CREDIT_BASE_SCORE + (CREDITS[studentId] ?? 0) + creditDeltaOf(studentId),
    [creditDeltaOf],
  );

  /** 某个单是否已被系统判定超时结束 */
  const timeoutOf = useCallback(
    (taskId: number) => ops.timeouts[String(taskId)] ?? null,
    [ops],
  );

  /**
   * 某一单的评价。
   *
   * 用户提交的评价优先（ops.reviews）；
   * 没有用户评价时，回退到数据库快照里的只读评价。
   */
  const reviewOf = useCallback(
    (taskId: number): LiveReview | null => {
      const live = ops.reviews[String(taskId)];
      if (live) return live;
      /* 数据库快照：评价挂在接单记录 id 上 */
      const acc = ACCEPTANCES.find((a) => a.taskId === taskId);
      if (!acc) return null;
      const db = REVIEWS[String(acc.id)];
      if (!db) return null;
      const task = TASKS.find((t) => t.id === taskId);
      if (!task) return null;
      return {
        id: db.id,
        taskId,
        acceptanceId: acc.id,
        reviewerId: task.publisherId,
        revieweeId: acc.acceptorId,
        rating: db.rating,
        content: db.content,
        createdAt: db.createdAt,
      };
    },
    [ops],
  );

  /** 某个接单人收到的全部评价 */
  const reviewsOfStudent = useCallback(
    (studentId: string) => {
      const live = Object.values(ops.reviews).filter((r) => r.revieweeId === studentId);
      const liveTaskIds = new Set(live.map((r) => r.taskId));
      const db = Object.values(REVIEWS)
        .map((rv) => {
          const acc = ACCEPTANCES.find((a) => a.id === rv.id);
          if (!acc || acc.acceptorId !== studentId) return null;
          const task = TASKS.find((t) => t.id === acc.taskId);
          if (!task) return null;
          return {
            id: rv.id,
            taskId: acc.taskId,
            acceptanceId: acc.id,
            reviewerId: task.publisherId,
            revieweeId: acc.acceptorId,
            rating: rv.rating,
            content: rv.content,
            createdAt: rv.createdAt,
          } satisfies LiveReview;
        })
        .filter((r): r is LiveReview => r !== null)
        .filter((r) => !liveTaskIds.has(r.taskId));
      return [...live, ...db].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    [ops],
  );

  /**
   * 某个单的有效结束类型。
   *
   * 数据来源有三处，要合并起来，界面才能显示正确的终态：
   *   1. 现场操作里的接单记录（最新，优先级最高）
   *   2. 数据库快照里的接单记录
   *   3. 系统判定出的超时结论（ops.timeouts）
   *
   * 另外：数据库快照里存在「接单已撤回，但委托 status 标成 COMPLETED」的情况
   *（撤回后又被人接走并完成）。这种情况按真正完成的那条接单记录算，
   * 否则会出现「委托已完成但订单详情显示接单人撤回」的矛盾。
   */
  const effectiveEndTypeOf = useCallback(
    (taskId: number, accEndType?: EndType | ""): EndType | "" => {
      /* 1. 传入的接单记录（调用方已经选好的那条） */
      if (accEndType) return accEndType;

      /* 2. 现场操作里的接单 */
      const live = ops.acceptances[String(taskId)];
      if (live?.endType) return live.endType as EndType;

      /* 3. 数据库快照 —— 一个单可能有多条接单记录，取「最靠后」的那条 */
      const dbAccs = ACCEPTANCES.filter((a) => a.taskId === taskId);
      if (dbAccs.length > 0) {
        const last = dbAccs[dbAccs.length - 1];
        if (last.endType) return last.endType as EndType;
      }

      /* 4. 系统判定的超时 */
      const t = ops.timeouts[String(taskId)];
      return (t?.endType as EndType | undefined) ?? "";
    },
    [ops],
  );

  /** 某人的接单统计（本次演示中新增的部分） */
  const liveStatsOf = useCallback(
    (studentId: string) => {
      const live = Object.values(ops.acceptances).filter(
        (a) => a.acceptorId === studentId,
      );
      const done = live.filter((a) => a.endType === "COMPLETED");
      return {
        acceptedCount: live.length,
        completedCount: done.length,
        earnings: ops.earnings[studentId] ?? 0,
      };
    },
    [ops],
  );

  return {
    ops,
    acceptanceOf,
    currentAcceptanceOf,
    acceptancesOfStudent,
    appealDecisionOf,
    submittedAppeals,
    topUpOf,
    contactRequestOf,
    incomingContactRequests,
    creditAdjustmentsOf,
    creditDeltaOf,
    scoreOf,
    timeoutOf,
    reviewOf,
    reviewsOfStudent,
    effectiveEndTypeOf,
    liveStatsOf,
    isReleased,
    earningsDeltaOf,
  };
}
