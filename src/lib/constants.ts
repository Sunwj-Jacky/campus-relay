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
