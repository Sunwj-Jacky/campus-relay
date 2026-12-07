/**
 * 平台业务常量 —— 桌面端 / 手机端 / 管理台共用
 * 改动这里，三端同时生效。
 */

/**
 * 委托报酬上限（模拟币）。
 * 报酬由委托人自行输入，上限 200 模拟币。
 */
export const MAX_REWARD = 200;

/** 报酬下限（模拟币） */
export const MIN_REWARD = 1;

/** 报酬快捷金额 */
export const REWARD_PRESETS = [5, 10, 20, 50, 100, 200] as const;

/**
 * 把任意输入规整成合法的报酬金额。
 * 超上限截断到 MAX_REWARD，低于下限抬到 MIN_REWARD。
 */
export function clampReward(value: number): number {
  if (!Number.isFinite(value)) return MIN_REWARD;
  return Math.min(MAX_REWARD, Math.max(MIN_REWARD, Math.round(value)));
}

/* ============================================================
   申诉
   ============================================================ */

/** 申诉理由选项 —— 对应 Appeal.reason */
export const APPEAL_REASONS = [
  "对信誉扣分提出异议",
  "对已结算的报酬提出异议",
  "对被取消的委托提出异议",
  "接单方未按约定完成",
  "凭证或交接记录有误",
  "其他异议",
] as const;

export type AppealReason = (typeof APPEAL_REASONS)[number];

/** 申诉对应的处理状态文案 */
export const APPEAL_STATUS_TEXT: Record<string, string> = {
  PENDING: "待审",
  APPROVED: "已通过",
  REJECTED: "已驳回",
  PENDING_COMPENSATION: "待补偿",
};

/** 申诉状态对应的标签色（手机端 m-tag-*） */
export const APPEAL_STATUS_TONE: Record<string, string> = {
  PENDING: "m-tag-orange",
  APPROVED: "m-tag-green",
  REJECTED: "m-tag-red",
  PENDING_COMPENSATION: "m-tag-gray",
};
