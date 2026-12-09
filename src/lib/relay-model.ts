/**
 * 后端接口模型 → 前端模型
 * ------------------------------------------------------------
 * 新版后端在「委托列表 / 委托详情 / 我发布的」三个接口里返回
 * `expiry_reason`，用于区分两类到期结束的委托：
 *
 *   UNACCEPTED             到期无人接单
 *                          （包括曾有人接单、后来撤回或被撤销，之后无人再接）
 *   ACCEPTED_NOT_PICKED_UP 已接单，超时未取物
 *
 * 旧版接口没有这个字段 —— 前端统一映射为 null，界面显示「超时结束」。
 *
 * 所有接口数据进入前端前都先经过这里，后续接入真实后端时只需要
 * 把 API 返回的 snake_case 记录交给 mapRelayTask 即可。
 */

/** 到期结束的原因（只对 EXPIRED 状态有意义） */
export type ExpiryReason = "UNACCEPTED" | "ACCEPTED_NOT_PICKED_UP";

/** 接口里可能出现的原始字段（兼容 snake_case / camelCase） */
export interface RawTaskLike {
  expiry_reason?: unknown;
  expiryReason?: unknown;
}

/**
 * 把后端返回的 expiry_reason 归一化。
 * 无法识别 / 旧版接口缺字段 → null（界面回退为「超时结束」）。
 */
export function normalizeExpiryReason(value: unknown): ExpiryReason | null {
  const s = String(value ?? "")
    .trim()
    .toUpperCase();
  if (s === "UNACCEPTED") return "UNACCEPTED";
  if (s === "ACCEPTED_NOT_PICKED_UP") return "ACCEPTED_NOT_PICKED_UP";
  return null;
}

/**
 * 接收一条接口委托记录，映射为前端使用的字段。
 * 除了 expiry_reason → expiryReason 之外，其余字段原样保留。
 */
export function mapRelayTask<T extends RawTaskLike>(
  raw: T,
): T & { expiryReason: ExpiryReason | null } {
  return {
    ...raw,
    expiryReason: normalizeExpiryReason(raw.expiry_reason ?? raw.expiryReason),
  };
}

/** 批量映射 */
export function mapRelayTasks<T extends RawTaskLike>(
  rawList: readonly T[],
): (T & { expiryReason: ExpiryReason | null })[] {
  return rawList.map(mapRelayTask);
}
