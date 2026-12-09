/**
 * 发布页「时间窗口」计算
 * ------------------------------------------------------------
 * 窗口时长 = 截止时间 − 可取时间。
 * 支持跨天（23:30 → 次日 01:00 = 1 小时 30 分）。
 * 时间未填全或截止时间不晚于可取时间时，返回提示文案而不是时长。
 */

const STAMP_RE = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/;

function toDate(value: string): Date | null {
  const m = STAMP_RE.exec((value || "").trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m;
  const date = new Date(
    Number(y),
    Number(mo) - 1,
    Number(d),
    Number(h),
    Number(mi),
    Number(s ?? 0),
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

/** 分钟数 →「3 小时」「1 小时 30 分」「45 分钟」 */
export function formatDuration(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  if (mins < 60) return `${mins} 分钟`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} 小时` : `${h} 小时 ${m} 分`;
}

export interface WindowResult {
  ok: boolean;
  /** 合法时的分钟数 */
  minutes: number;
  /** 展示文字：3 小时 / 1 小时 30 分 / 提示检查时间 */
  text: string;
}

/**
 * 计算时间窗口。
 * @param available 可取时间 "YYYY-MM-DD HH:mm[:ss]"
 * @param deadline  截止时间 "YYYY-MM-DD HH:mm[:ss]"
 */
export function describeWindow(available: string, deadline: string): WindowResult {
  const start = toDate(available);
  const end = toDate(deadline);
  if (!start || !end) {
    return { ok: false, minutes: 0, text: "请先填写完整的可取与截止时间" };
  }
  const diff = end.getTime() - start.getTime();
  if (diff <= 0) {
    return { ok: false, minutes: 0, text: "截止时间需晚于可取时间，请检查时间" };
  }
  const minutes = diff / 60000;
  return { ok: true, minutes, text: formatDuration(minutes) };
}
