/**
 * 联系方式脱敏
 * ------------------------------------------------------------
 * 官方依据 framework/security.md：
 *
 *   手机号 —— 位数不少于 10 位时，只显示前三位和最后两位，
 *            如 `156*****77`。
 *
 * 平台规则（全平台统一）：
 *   · **手机号、微信号一律脱敏后展示**，即使对方已同意交换
 *   · 完整值只能由用户主动点击「复制完整联系方式」取得
 *   · 脱敏值仅在「同一笔委托、双方均已同意」的范围内出现
 *
 * 小程序端有一份等价实现：miniprogram/utils/contact-mask.js
 * 两侧规则保持一致，改动请同步。
 */

/** 手机号判定：纯数字且长度 ≥ 10 */
function isPhone(contact: string): boolean {
  return /^\d{10,}$/.test(contact.replace(/[\s-]/g, ""));
}

/**
 * 联系方式脱敏。
 *
 * @param contact 原始联系方式（手机号 / 微信号 / 其他）
 * @returns 脱敏后的展示字符串；空值返回空串
 */
export function maskContact(contact?: string | null): string {
  if (!contact) return "";
  const value = contact.trim();
  if (!value) return "";

  /* 手机号：前三位 + 后两位 */
  if (isPhone(value)) {
    const digits = value.replace(/[\s-]/g, "");
    return `${digits.slice(0, 3)}****${digits.slice(-2)}`;
  }

  /* 微信号 / 其他账号：
     保留首尾各 2 位，中间用 **** 代替；过短的直接全掩 */
  if (value.length <= 4) {
    return value.replace(/./g, "*");
  }
  if (value.length <= 6) {
    return value.slice(0, 2) + "****";
  }
  return `${value.slice(0, 2)}****${value.slice(-2)}`;
}

/**
 * 联系方式的展示类型（用于界面提示文案）。
 */
export function contactKind(contact?: string | null): "phone" | "wechat" | "other" {
  if (!contact) return "other";
  const value = contact.trim();
  if (isPhone(value)) return "phone";
  if (/^(wx|weixin|微信)/i.test(value) || /^[a-zA-Z][-_a-zA-Z0-9]{4,19}$/.test(value)) {
    return "wechat";
  }
  return "other";
}
