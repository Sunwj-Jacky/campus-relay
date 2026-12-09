/* ============================================================
   平台支持信息 —— 忘记密码弹窗等共用
   ============================================================ */

/** 平台管理员 / 客服邮箱 */
export const SUPPORT_EMAIL = "sunweijie2024201578@ruc.edu.cn";
/** 平台管理员姓名 */
export const SUPPORT_NAME = "孙炜杰";

/**
 * 平台业务常量 —— 桌面端 / 手机端 / 管理台共用
 * 改动这里，三端同时生效。
 */

/**
 * 委托报酬上限（元）。
 * 报酬由发布人自行输入，上限 200 元。
 */
export const MAX_REWARD = 200;

/** 报酬下限（元） */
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

/**
 * 申诉理由选项 —— 对应 Appeal.reason
 *
 * 平台不代收报酬、不参与资金流转，因此不设「收益结算争议」类事由；
 * 涉及报酬的争议通过线下协商解决，平台只核实并记录处理事实。
 */
export const APPEAL_REASONS = [
  "对信誉扣分提出异议",
  "因不可抗力无法按时完成",
  "对取消责任认定有异议",
  "接单方未按约定完成",
  "凭证或交接记录有误",
  "其他异议",
] as const;

export type AppealReason = (typeof APPEAL_REASONS)[number];

/**
 * Transaction.type 的中文口径。
 * 平台的金额口径是「累计接单报酬」，没有可被扣减的账户余额，
 * 因此这里统一用「记录」而不是「扣款 / 退款」的说法。
 */
export const TX_TYPE_TEXT: Record<string, string> = {
  INITIAL: "注册记录",
  FREEZE: "委托发布记录",
  SETTLEMENT: "完成收益记录",
  REFUND: "取消记录",
  APPEAL_ADJUSTMENT: "申诉处理记录",
};

/** 申诉对应的处理状态文案 */
export const APPEAL_STATUS_TEXT: Record<string, string> = {
  PENDING: "待处理",
  APPROVED: "申诉成立",
  REJECTED: "申诉不成立",
  PENDING_COMPENSATION: "需补充材料",
  REPLIED: "已回复",
};

/** 申诉状态对应的标签色（手机端 m-tag-*） */
export const APPEAL_STATUS_TONE: Record<string, string> = {
  PENDING: "m-tag-orange",
  APPROVED: "m-tag-green",
  REJECTED: "m-tag-red",
  PENDING_COMPENSATION: "m-tag-gray",
  REPLIED: "m-tag-gray",
};
