/**
 * Campus Relay — 数据层
 *
 * 所有数据来自课程项目数据库 ruc_campus 的 17 张关系表（由 _etl.py 从
 * ruc_campus_mysql/csv 导出）。类型严格对应真实表结构：
 *
 *   Student        -> STUDENTS
 *   Location      -> LOCATIONS      (+ LocationAlias -> aliases)
 *   Task          -> TASKS          (+ ItemPackage -> packageName)
 *   Item          -> TASKS[].items  (+ Image -> images)
 *   TaskAcceptance-> ACCEPTANCES    (+ Image -> evidence)
 *   Review        -> REVIEWS
 *   CreditLedger  -> CREDITS
 *   CurrencyLedger-> BALANCES
 *   Appeal        -> APPEALS
 *   Transaction   -> TRANSACTIONS
 *   Administrator -> ADMINS
 */

import { mapRelayTasks, type ExpiryReason } from "./relay-model";
import LOCATIONS_RAW from "./data/locations.json";
import ZONES_RAW from "./data/zones.json";
import TASKS_RAW from "./data/tasks.json";
import ACCEPTANCES_RAW from "./data/acceptances.json";
import STUDENTS_RAW from "./data/students.json";
import REVIEWS_RAW from "./data/reviews.json";
import APPEALS_RAW from "./data/appeals.json";
import TRANSACTIONS_RAW from "./data/transactions.json";
import ADMINS_RAW from "./data/admins.json";
import CREDITS_RAW from "./data/credits.json";
import BALANCES_RAW from "./data/balances.json";
import CONTACTS_RAW from "./data/contacts.json";
import TZ_LOCATIONS_RAW from "./data/locations-tongzhou.json";
import TZ_ZONES_RAW from "./data/zones-tongzhou.json";

/* ============================================================
   校区
   ------------------------------------------------------------
   中关村校区是原有数据；通州校区来自 OpenStreetMap 公开数据
   （campus way/645644236，ODbL），地点为校区内主要建筑与设施。
   ============================================================ */

export type CampusKey = "zhongguancun" | "tongzhou";

export const CAMPUS_INFO: Record<
  CampusKey,
  { key: CampusKey; short: string; label: string; en: string; center: { lon: number; lat: number } }
> = {
  zhongguancun: {
    key: "zhongguancun",
    short: "中关村校区",
    label: "中国人民大学 · 中关村校区",
    en: "Zhongguancun",
    center: { lon: 116.307, lat: 39.9694 },
  },
  tongzhou: {
    key: "tongzhou",
    short: "通州校区",
    label: "中国人民大学 · 通州校区",
    en: "Tongzhou",
    center: { lon: 116.7402, lat: 39.9049 },
  },
};

export const CAMPUS_KEYS: CampusKey[] = ["zhongguancun", "tongzhou"];

export function parseCampus(raw?: string | null): CampusKey {
  return raw === "tongzhou" ? "tongzhou" : "zhongguancun";
}

export function campusOfTask(task: { campus?: CampusKey | null }): CampusKey {
  return task.campus === "tongzhou" ? "tongzhou" : "zhongguancun";
}

export function campusOfLocation(loc: { campus?: CampusKey | null }): CampusKey {
  return loc.campus === "tongzhou" ? "tongzhou" : "zhongguancun";
}

/* ============================================================
   枚举（与数据库 CHECK 约束一致）
   ============================================================ */

/** Task.status 的 7 个合法取值 */
export const TASK_STATUS = [
  "OPEN",
  "ACCEPTED",
  "PICKED_UP",
  "CONFIRMING",
  "COMPLETED",
  "CANCELED",
  "EXPIRED",
] as const;
export type TaskStatus = (typeof TASK_STATUS)[number];

/** TaskAcceptance.end_type */
export const END_TYPES = [
  "COMPLETED",
  "AGENT_WITHDRAW",
  "PUBLISHER_CANCEL",
  "TIMEOUT",
  "ADMIN_TERMINATE",
] as const;
export type EndType = (typeof END_TYPES)[number];

/** Review.rating */
export type Rating = "GOOD" | "NEUTRAL" | "BAD";

/** Appeal.status —— REPLIED 为管理员只写自由回复、未给出结论时的状态 */
export type AppealStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "PENDING_COMPENSATION"
  | "REPLIED";

/**
 * Transaction.transaction_type
 * 说明：数据库快照沿用原有的枚举值，但其含义已按新口径解读 ——
 * FREEZE 记录的是「委托发布时金额锁定」，SETTLEMENT 记录的是「完成后计入接单人收益」，
 * 不再表示可被扣减的账户余额。
 */
export type TransactionType =
  | "INITIAL" | "FREEZE" | "SETTLEMENT" | "REFUND" | "APPEAL_ADJUSTMENT";

/** Image.evidence_stage */
export type EvidenceStage = "PICKUP" | "DELIVERY";

export const STATUS_LABEL: Record<TaskStatus, string> = {
  OPEN: "待接单",
  ACCEPTED: "已接单",
  PICKED_UP: "已取物",
  CONFIRMING: "待确认",
  COMPLETED: "已完成",
  CANCELED: "已取消",
  EXPIRED: "已过期",
};

export const END_TYPE_LABEL: Record<EndType, string> = {
  COMPLETED: "完成",
  AGENT_WITHDRAW: "接单人撤回",
  PUBLISHER_CANCEL: "发布人取消",
  TIMEOUT: "超时",
  ADMIN_TERMINATE: "管理员终止",
};

export const RATING_LABEL: Record<Rating, string> = {
  GOOD: "好评",
  NEUTRAL: "中评",
  BAD: "差评",
};

/** 评价档位对应的信誉分变动 */
export const REVIEW_CREDIT_DELTA: Record<Rating, number> = {
  GOOD: 1,
  NEUTRAL: 0,
  BAD: -3,
};

/** 评价档位的规范文案（规则文案里用「满意 / 一般 / 不满意」） */
export const RATING_TEXT: Record<Rating, string> = {
  GOOD: "满意",
  NEUTRAL: "一般",
  BAD: "不满意",
};

/** 评价档位对应的信誉分变动文案 */
export const RATING_CREDIT_TEXT: Record<Rating, string> = {
  GOOD: "+1",
  NEUTRAL: "0",
  BAD: "−3",
};

/* ============================================================
   实体类型
   ============================================================ */

export interface CampusLocation {
  id: number;
  name: string;
  lon: number;
  lat: number;
  type: string;
  desc: string;
  aliases: string[];
  /** 所属校区；旧数据没有该字段时按中关村处理 */
  campus?: CampusKey;
  /** 通州地点使用；中关村地点为兼容保留 */
  zone?: string;
}

export interface Zone {
  key: string;
  name: string;
  en: string;
  side: string;
  lon: number;
  lat: number;
  count: number;
  types: string[];
  landmarks: string[];
  /** 片区搜索别名（通州校区按调研文档补充） */
  aliases?: string[];
  /** 所属校区；旧数据没有该字段时按中关村处理 */
  campus?: CampusKey;
}

export interface TaskItem {
  id: number;
  name: string;
  /** 同名物品的数量（真实数据中一个包裹内可含多件同名物品） */
  count: number;
  category: string;
  desc: string;
  tags: string[];
  detail: string;
  images: string[];
}

export interface RelayTask {
  id: number;
  code: string;
  publisherId: string;
  /** 所属校区；旧数据没有该字段时按中关村处理 */
  campus?: CampusKey;
  /**
   * 到期结束的原因（仅 status = EXPIRED 时有意义）。
   * 由 relay-model.ts 从接口的 expiry_reason 映射而来；
   * 旧版接口没有这个字段时为 null → 显示「超时结束」。
   */
  expiryReason?: ExpiryReason | null;
  /** 服务端返回的有效接单编号（列表接口可能没有接单明细，但会带这个字段） */
  acceptanceId?: number | null;
  /** 服务端返回的接单人学号（同上） */
  acceptorId?: string;
  title: string;
  desc: string;
  reward: number;
  pickupId: number;
  pickupDetail: string;
  deliveryId: number;
  deliveryDetail: string;
  publishedAt: string;
  availableFrom: string;
  deadline: string;
  status: TaskStatus;
  canceledAt: string;
  cancelReason: string;
  packageName: string;
  zone: string;
  items: TaskItem[];
}

export interface Acceptance {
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
  evidence: { stage: EvidenceStage | ""; path: string; caption: string }[];
}

export interface Student {
  /** 学号 —— 10 位数字，账户主码与登录名（用户名允许重名） */
  id: string;
  name: string;
  registeredAt: string;
  status: string;
  balance: number;
  frozen: number;
  score: number;
  publishedCount: number;
  acceptedCount: number;
  completedCount: number;
  /**
   * 联系方式（微信号 / 手机号）。
   * 属于隐私信息 —— 默认不公开，需要对方同意交换申请后才显示。
   */
  contact?: string;
  /** PBKDF2-SHA256 哈希，格式 pbkdf2_sha256$iterations$hex_salt$hex_digest */
  passwordHash?: string;
}

export interface Review {
  id: number;
  rating: Rating;
  content: string;
  createdAt: string;
  status: string;
}

export interface Appeal {
  id: number;
  appellantId: string;
  targetTransactionId: number | null;
  targetCreditId: number | null;
  reason: string;
  evidence: string;
  createdAt: string;
  status: AppealStatus;
  reviewerId: string;
  resolution: string;
  reviewedAt: string;
}

export interface Transaction {
  id: number;
  taskId: number | null;
  type: TransactionType;
  createdAt: string;
  appealId: number | null;
  desc: string;
}

export interface Admin {
  id: number;
  username: string;
  name: string;
  /** PBKDF2-SHA256 哈希，格式同 Student.passwordHash */
  passwordHash?: string;
  /**
   * 该管理员对应的用户账户主码。
   * 管理员也是普通人 —— 通过这个外键同样可以发布委托、接单、
   * 拥有累计接单报酬与信誉分，只是额外多了申诉审理权限。
   */
  studentId?: string;
}

/* ============================================================
   数据
   ============================================================ */

export const ZHONGGUANCUN_LOCATIONS = (LOCATIONS_RAW as CampusLocation[]).map((l) => ({
  ...l,
  campus: "zhongguancun" as CampusKey,
}));
export const TONGZHOU_LOCATIONS = (TZ_LOCATIONS_RAW as CampusLocation[]).map((l) => ({
  ...l,
  campus: "tongzhou" as CampusKey,
}));
/** 三端共用的完整地点表：中关村 + 通州 */
export const LOCATIONS = [...ZHONGGUANCUN_LOCATIONS, ...TONGZHOU_LOCATIONS];

export const ZHONGGUANCUN_ZONES = (ZONES_RAW as Zone[]).map((z) => ({
  ...z,
  campus: "zhongguancun" as CampusKey,
}));
export const TONGZHOU_ZONES = (TZ_ZONES_RAW as Zone[]).map((z) => ({
  ...z,
  campus: "tongzhou" as CampusKey,
}));
/** 三端共用的完整片区表 */
export const ZONES = [...ZHONGGUANCUN_ZONES, ...TONGZHOU_ZONES];

export const TASKS = (mapRelayTasks(TASKS_RAW as RelayTask[]) as RelayTask[]).map((t) => ({
  ...t,
  campus: t.campus ?? ("zhongguancun" as CampusKey),
}));
export const ACCEPTANCES = ACCEPTANCES_RAW as Acceptance[];
export const STUDENTS = STUDENTS_RAW as Student[];
export const REVIEWS = REVIEWS_RAW as Record<string, Review>;
export const APPEALS = APPEALS_RAW as Appeal[];
export const TRANSACTIONS = TRANSACTIONS_RAW as Transaction[];
export const ADMINS = ADMINS_RAW as Admin[];
export const CREDITS = CREDITS_RAW as Record<string, number>;
/**
 * CurrencyLedger 快照 —— 平台已取消「账户余额 / 冻结余额」模型，
 * 金额统一以「累计接单报酬」口径呈现，此处仅保留数据库原始快照供参考。
 */
export const BALANCES = BALANCES_RAW as Record<string, { balance: number; frozen: number }>;
/**
 * 联系方式表 —— 主码 → 微信号 / 手机号。
 * 属于隐私信息，默认不公开，需要对方同意交换申请后才显示。
 */
export const CONTACTS = CONTACTS_RAW as Record<string, string>;

/* ============================================================
   查询
   ============================================================ */

const locIndex = new Map(LOCATIONS.map((l) => [l.id, l]));
const taskIndex = new Map(TASKS.map((t) => [t.id, t]));
const studentIndex = new Map(STUDENTS.map((s) => [s.id, s]));

export function getLocation(id?: number | null): CampusLocation | undefined {
  if (id == null) return undefined;
  return locIndex.get(id);
}

export function getTask(id?: number | null): RelayTask | undefined {
  if (id == null) return undefined;
  return taskIndex.get(id);
}

export function getStudent(id?: string | null): Student | undefined {
  if (!id) return undefined;
  return studentIndex.get(id);
}

/**
 * 取某个用户的联系方式（微信号 / 手机号）。
 * 属于隐私信息 —— 只有在对方同意交换申请后才应该展示给请求方。
 */
export function getContact(id?: string | null): string | undefined {
  if (!id) return undefined;
  const fromDb = STUDENTS.find((s) => s.id === id)?.contact ?? CONTACTS[id];
  if (fromDb) return fromDb;
  /* 本地注册的用户 —— 联系方式存在本机注册表里 */
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem("campus-relay.registry");
    if (!raw) return undefined;
    const list = JSON.parse(raw) as { id: string; contact: string }[];
    return list.find((r) => r.id === id)?.contact;
  } catch {
    return undefined;
  }
}

/**
 * 信誉分基线分。
 *
 * 平台的信誉分是「基线 100 分 + 全部信誉流水累计值」：
 * 注册即为 100 分，之后每一次履约 / 评价 / 管理员调整都在此基础上增减。
 * 数据库快照里 Student.score 保存的是流水累计值（不是最终分），
 * 因此最终分需要加上这个基线。
 */
export const CREDIT_BASE_SCORE = 100;

/**
 * 某个账户的信誉分（数据库快照部分）。
 * = 基线 100 + 该账户全部信誉流水的累计值。
 */
export function baseScoreOf(studentId: string): number {
  return CREDIT_BASE_SCORE + (CREDITS[studentId] ?? 0);
}

/**
 * 某个用户的公开档案（可以在单号页展示，不含隐私信息）。
 */
export interface PublicProfile {
  id: string;
  name: string;
  score: number;
  publishedCount: number;
  acceptedCount: number;
  completedCount: number;
  registeredAt: string;
}

export function getPublicProfile(id?: string | null): PublicProfile | undefined {
  const s = getStudent(id);
  if (!s) return undefined;
  return {
    id: s.id,
    name: s.name,
    score: baseScoreOf(s.id),
    publishedCount: s.publishedCount,
    acceptedCount: s.acceptedCount,
    completedCount: s.completedCount,
    registeredAt: s.registeredAt,
  };
}

/**
 * 本地注册表的公开档案（不在数据库快照里的用户）。
 * 前端阶段注册的用户同样可以发布 / 接单，所以也要能被看到。
 */
export function getLocalPublicProfile(
  id?: string | null,
): PublicProfile | undefined {
  if (!id) return undefined;
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem("campus-relay.registry");
    if (!raw) return undefined;
    const list = JSON.parse(raw) as {
      id: string;
      name: string;
      registeredAt: string;
    }[];
    const r = list.find((x) => x.id === id);
    if (!r) return undefined;
    return {
      id: r.id,
      name: r.name,
      score: CREDIT_BASE_SCORE,
      publishedCount: 0,
      acceptedCount: 0,
      completedCount: 0,
      registeredAt: r.registeredAt,
    };
  } catch {
    return undefined;
  }
}

/** 按管理员用户名查找（登录用） */
export function getAdmin(username?: string | null): Admin | undefined {
  if (!username) return undefined;
  return ADMINS.find((a) => a.username === username);
}

/**
 * 管理员对应的主码。
 * 管理员账号在 Student 表中有一一对应的用户账户，
 * 通过它管理员才能像普通人一样发布委托、接单、看收益与信誉。
 */
export function adminStudentId(admin?: Admin | null): string | undefined {
  return admin?.studentId;
}

/** 管理员主码 → 管理员（反向查找） */
export function adminOfStudent(studentId?: string | null): Admin | undefined {
  if (!studentId) return undefined;
  return ADMINS.find((a) => a.studentId === studentId);
}

export function getZone(key?: string | null): Zone | undefined {
  if (!key) return undefined;
  return ZONES.find((z) => z.key === key);
}

export function getReview(acceptanceId: number): Review | undefined {
  return REVIEWS[String(acceptanceId)];
}

/** 按 task_id 索引接单记录 */
export const ACCEPTANCES_BY_TASK = ACCEPTANCES.reduce<Record<number, Acceptance[]>>(
  (acc, a) => {
    (acc[a.taskId] ||= []).push(a);
    return acc;
  },
  {},
);

/** 某学生接过的单 */
export function acceptancesOf(studentId: string): Acceptance[] {
  return ACCEPTANCES.filter((a) => a.acceptorId === studentId);
}

/**
 * 某学生的累计接单报酬（数据库快照部分）。
 *
 * 金额不是账户余额 —— 它表示「因为接单一共赚过多少钱」，
 * 所以只统计已完成结算的委托，单调递增，不会因为花钱而减少。
 *
 * 注意：平台不代收报酬 —— 双方自行线下转账，平台只做统计展示。
 */
export function baseEarningsOf(studentId: string): number {
  return ACCEPTANCES.filter(
    (a) => a.acceptorId === studentId && a.endType === "COMPLETED",
  ).reduce((sum, a) => sum + (getTask(a.taskId)?.reward ?? 0), 0);
}

/**
 * 某学生的接单统计（数据库快照部分）。
 *
 * · acceptedCount  —— 接过的单数（含进行中）
 * · completedCount —— 成功完成的单数
 * · earnings       —— 累计接单报酬（已完成单的报酬之和）
 */
export interface RelayStats {
  /** 接过的单数（含进行中与已结束） */
  acceptedCount: number;
  /** 成功完成的单数 */
  completedCount: number;
  /** 累计接单报酬 */
  earnings: number;
}

export function baseStatsOf(studentId: string): RelayStats {
  const accs = ACCEPTANCES.filter((a) => a.acceptorId === studentId);
  const done = accs.filter((a) => a.endType === "COMPLETED");
  return {
    acceptedCount: accs.length,
    completedCount: done.length,
    earnings: done.reduce((sum, a) => sum + (getTask(a.taskId)?.reward ?? 0), 0),
  };
}

/** 某学生发布的单 */
export function tasksOf(studentId: string): RelayTask[] {
  return TASKS.filter((t) => t.publisherId === studentId);
}

/**
 * 订单的展示状态 —— 在数据库 status 之上叠加「超时自动结束」。
 *
 * 平台规则：
 * · 已过截止时间且还没有人接单 → 超时未接单
 * · 已过截止时间但有人接单且未完成 → 超时未完成
 * · 双方都确认过 → 已完成
 * · 有人接单但没到截止时间 → 进行中
 */
export type OrderState =
  | "COMPLETED"
  | "IN_PROGRESS"
  | "UNACCEPTED"
  | "TIMEOUT_UNACCEPTED"
  | "TIMEOUT_INCOMPLETE"
  /* 数据库 status = EXPIRED，按 expiry_reason 细分 */
  | "EXPIRED_UNACCEPTED"
  | "EXPIRED_NOT_PICKED_UP"
  | "EXPIRED_UNKNOWN"
  | "CANCELED";

export const ORDER_STATE_LABEL: Record<OrderState, string> = {
  COMPLETED: "已完成",
  IN_PROGRESS: "进行中",
  UNACCEPTED: "未接单",
  TIMEOUT_UNACCEPTED: "超时未接单",
  TIMEOUT_INCOMPLETE: "超时未完成",
  EXPIRED_UNACCEPTED: "到期无人接单",
  EXPIRED_NOT_PICKED_UP: "已接单，超时未取物",
  EXPIRED_UNKNOWN: "超时结束",
  CANCELED: "已取消",
};

/**
 * 订单状态的分组筛选。
 * ALL 之外的分组是互斥的；TIMEOUT 是两个超时状态的合集。
 */
export const ORDER_STATE_FILTERS = [
  { key: "ALL", label: "全部" },
  { key: "UNACCEPTED", label: "未接单" },
  { key: "IN_PROGRESS", label: "进行中" },
  { key: "COMPLETED", label: "已完成" },
  { key: "TIMEOUT", label: "超时" },
  { key: "CANCELED", label: "已取消" },
] as const;

export type OrderStateFilter = (typeof ORDER_STATE_FILTERS)[number]["key"];

/** 订单状态 → 筛选分组 */
export function orderStateFilterOf(state: OrderState): OrderStateFilter {
  if (
    state === "TIMEOUT_UNACCEPTED" ||
    state === "TIMEOUT_INCOMPLETE" ||
    state === "EXPIRED_UNACCEPTED" ||
    state === "EXPIRED_NOT_PICKED_UP" ||
    state === "EXPIRED_UNKNOWN"
  ) {
    return "TIMEOUT";
  }
  return state;
}

/** 某个状态是否落在给定的筛选分组里 */
export function matchesStateFilter(
  state: OrderState,
  filter: OrderStateFilter,
): boolean {
  if (filter === "ALL") return true;
  return orderStateFilterOf(state) === filter;
}

/** 订单状态 → 手机端标签色调（m-tag-* 类名） */
export function orderStateMobileTone(state: OrderState): string {
  switch (state) {
    case "COMPLETED":
      return "m-tag-green";
    case "IN_PROGRESS":
      return "m-tag-orange";
    case "TIMEOUT_UNACCEPTED":
    case "TIMEOUT_INCOMPLETE":
    case "EXPIRED_UNACCEPTED":
    case "EXPIRED_NOT_PICKED_UP":
    case "EXPIRED_UNKNOWN":
      return "m-tag-red";
    case "CANCELED":
      return "m-tag-gray";
    default:
      return "m-tag-red";
  }
}

/** 订单状态 → 桌面端 Tag 色调 */
export function orderStateTone(
  state: OrderState,
): "forest" | "brick" | "mustard" | "lilac" | "default" {
  switch (state) {
    case "COMPLETED":
      return "forest";
    case "IN_PROGRESS":
      return "mustard";
    case "TIMEOUT_UNACCEPTED":
    case "TIMEOUT_INCOMPLETE":
    case "EXPIRED_UNACCEPTED":
    case "EXPIRED_NOT_PICKED_UP":
    case "EXPIRED_UNKNOWN":
      return "brick";
    case "CANCELED":
      return "default";
    default:
      return "brick";
  }
}

/** 解析数据库里的时间戳（YYYY-MM-DD HH:mm:ss） */
export function parseStamp(stamp?: string | null): Date | null {
  if (!stamp) return null;
  const d = new Date(stamp.replace(" ", "T"));
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * 委托是否已过截止时间。
 *
 * `now` 由调用方传入（组件里用 `useNow()` 拿）。
 * 传入 null 表示「当前时间未知」—— 预渲染 / 首次 hydration 时按未超时处理，
 * 避免 Next.js 静态预渲染因为 `new Date()` 每次结果不同而报错。
 */
export function isPastDeadline(task: RelayTask, now?: Date | null): boolean {
  const d = parseStamp(task.deadline);
  if (!d) return false;
  if (!now) return false;
  return d.getTime() <= now.getTime();
}

/**
 * status = EXPIRED 的展示细分 —— 按后端 expiry_reason 区分。
 * 旧版接口没有 expiry_reason → EXPIRED_UNKNOWN（「超时结束」）。
 */
function expiredStateOf(task: RelayTask): OrderState {
  switch (task.expiryReason) {
    case "UNACCEPTED":
      return "EXPIRED_UNACCEPTED";
    case "ACCEPTED_NOT_PICKED_UP":
      return "EXPIRED_NOT_PICKED_UP";
    default:
      return "EXPIRED_UNKNOWN";
  }
}

/**
 * 计算委托的展示状态。
 *
 * @param task      委托
 * @param accepted  该委托是否有人接单（接单记录存在且未结束）
 * @param endedType 接单的结束类型（如果有）
 * @param pickedUp  接单是否已经确认取物（已取物的单过截止时间仍可继续送达）
 * @param now       当前时间
 */
export function orderStateOf(
  task: RelayTask,
  opts: {
    accepted?: boolean;
    endedType?: EndType | "";
    pickedUp?: boolean;
    now?: Date | null;
  } = {},
): OrderState {
  const { accepted = false, endedType = "", pickedUp = false, now = null } = opts;

  /* ---- 现场操作产生的终态（优先于静态快照） ---- */
  if (endedType === "COMPLETED") return "COMPLETED";
  if (endedType === "PUBLISHER_CANCEL" || endedType === "ADMIN_TERMINATE") return "CANCELED";

  /* ---- 委托本身的 status 是权威结论 ----
     数据库快照里存在「接单人撤回 → 又被人接走并完成」的情况，
     这时 task.status 是 COMPLETED，而接单记录有两条。
     以 task.status 为准，才能正确显示「已完成」。 */
  if (task.status === "COMPLETED") return "COMPLETED";
  if (task.status === "CANCELED") return "CANCELED";

  /* 到期结束的单按 expiry_reason 分别展示（两类都归入「超时」筛选）。
     必须放在 endedType=TIMEOUT 之前：数据库快照里这类单的接单记录
     往往也标了 TIMEOUT，但界面应以 expiry_reason 为准。 */
  if (task.status === "EXPIRED") return expiredStateOf(task);

  /* 系统判定超时结束 —— 超时未完成 */
  if (endedType === "TIMEOUT") return "TIMEOUT_INCOMPLETE";

  const expired = isPastDeadline(task, now);

  /* 服务端状态表示已被接单，只是详情接口没带接单明细 */
  if (
    task.status === "ACCEPTED" ||
    task.status === "PICKED_UP" ||
    task.status === "CONFIRMING"
  ) {
    if (
      task.status === "ACCEPTED" &&
      expired &&
      !pickedUp
    ) {
      return "TIMEOUT_INCOMPLETE";
    }
    return "IN_PROGRESS";
  }
  if (task.acceptanceId || task.acceptorId) {
    return expired ? "TIMEOUT_INCOMPLETE" : "IN_PROGRESS";
  }

  if (accepted) {
    /* 已确认取物：过截止时间仍保留送达 / 确认收货操作，状态保持进行中 */
    if (expired && !endedType && !pickedUp) return "TIMEOUT_INCOMPLETE";
    return "IN_PROGRESS";
  }

  /* 没有人接单（接单人已退出 / 被释放 / 从未有人接） */
  if (expired) return "TIMEOUT_UNACCEPTED";
  if (task.status === "OPEN") return "UNACCEPTED";
  return "UNACCEPTED";
}

/**
 * 列表页用的订单状态计算。
 *
 * 列表页只拿到 task本身，没有接单记录上下文，
 * 所以这里直接用数据库快照里的接单记录 + 状态字段来判断：
 * · status COMPLETED / 有 COMPLETED 接单 → 已完成
 * · status ACCEPTED / PICKED_UP / CONFIRMING → 进行中
 * · status OPEN 且已过截止时间 → 超时未接单
 * · status OPEN → 未接单
 */
export function orderStateOfTask(task: RelayTask, now?: Date | null): OrderState {
  if (task.status === "COMPLETED") return "COMPLETED";
  if (task.status === "CANCELED") return "CANCELED";
  /* 到期结束：按 expiry_reason 细分（UNACCEPTED / ACCEPTED_NOT_PICKED_UP / 旧数据回退） */
  if (task.status === "EXPIRED") return expiredStateOf(task);
  if (task.status === "PICKED_UP" || task.status === "CONFIRMING") {
    /* 已确认取物的单，过截止时间也继续送达，不判超时 */
    return "IN_PROGRESS";
  }
  if (task.status === "ACCEPTED") {
    /* 已接单但快照里还没取物 → 过截止时间按超时未完成展示 */
    if (isPastDeadline(task, now)) return "TIMEOUT_INCOMPLETE";
    return "IN_PROGRESS";
  }
  /* 服务端的有效接单编号：列表没有接单明细也算进行中 */
  if (task.acceptanceId || task.acceptorId) {
    return isPastDeadline(task, now) ? "TIMEOUT_INCOMPLETE" : "IN_PROGRESS";
  }
  if (isPastDeadline(task, now)) return "TIMEOUT_UNACCEPTED";
  return "UNACCEPTED";
}

/** 站点实时待接单（OPEN 且未过期） */
export const OPEN_TASKS = TASKS.filter((t) => t.status === "OPEN");

/** 按校区取委托、片区、地点 */
export function tasksOfCampus(campus: CampusKey) {
  return TASKS.filter((t) => campusOfTask(t) === campus);
}
export function zonesOfCampus(campus: CampusKey) {
  return ZONES.filter((z) => (z.campus ?? "zhongguancun") === campus);
}
export function locationsOfCampus(campus: CampusKey) {
  return LOCATIONS.filter((l) => campusOfLocation(l) === campus);
}
/** 进行中的单（含已接单/已取物/待确认） */
export const ACTIVE_TASKS = TASKS.filter(
  (t) => t.status === "ACCEPTED" || t.status === "PICKED_UP" || t.status === "CONFIRMING",
);

/** 各片区待接单量 */
export function openCountByZone(): Record<string, number> {
  const c: Record<string, number> = {};
  for (const t of OPEN_TASKS) c[t.zone] = (c[t.zone] || 0) + 1;
  return c;
}

/** 搜索规范化：大小写、全角空格、分隔符不影响匹配 */
function normalizeSearch(value?: string | null): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[\s·\-_/]/g, "")
    .replace(/[（）()]/g, "");
}

/** 地点搜索（名称 + 别名 + 类型 + 描述）；可按校区过滤 */
export function searchLocations(q: string, campus?: CampusKey): CampusLocation[] {
  const s = normalizeSearch(q);
  if (!s) return [];
  const scored: { loc: CampusLocation; score: number }[] = [];
  for (const l of LOCATIONS) {
    if (campus && campusOfLocation(l) !== campus) continue;
    let score = 0;
    const name = normalizeSearch(l.name);
    if (name.includes(s)) score += 100 - name.indexOf(s);
    for (const a of l.aliases) {
      const al = normalizeSearch(a);
      if (al.includes(s)) score += 60 - al.indexOf(s);
    }
    if (normalizeSearch(l.type).includes(s)) score += 25;
    if (l.desc && normalizeSearch(l.desc).includes(s)) score += 10;
    if (score > 0) scored.push({ loc: l, score });
  }
  return scored.sort((a, b) => b.score - a.score).map((x) => x.loc);
}

/** 地点类型分组统计 */
export function locationTypeStats(campus?: CampusKey) {
  const m = new Map<string, number>();
  for (const l of LOCATIONS) {
    if (campus && campusOfLocation(l) !== campus) continue;
    m.set(l.type, (m.get(l.type) || 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

/* ============================================================
   地图投影
   与 _build_geo.py 生成的 campus-geo.json 使用完全一致的 bbox 与参数，
   保证 OSM 建筑轮廓与数据库坐标严格对齐。
   ============================================================ */

export const CAMPUS_BOUNDS = {
  minLon: 116.2995,
  maxLon: 116.3145,
  minLat: 39.9658,
  maxLat: 39.9730,
};

export const CAMPUS_BOUNDS_TONGZHOU = {
  minLon: 116.7325,
  maxLon: 116.7478,
  minLat: 39.9005,
  maxLat: 39.9094,
};

export const CAMPUS_BOUNDS_BY_KEY: Record<CampusKey, typeof CAMPUS_BOUNDS> = {
  zhongguancun: CAMPUS_BOUNDS,
  tongzhou: CAMPUS_BOUNDS_TONGZHOU,
};

export function projectFor(
  campus: CampusKey,
  lon: number,
  lat: number,
  w: number,
  h: number,
  pad = 0.07,
) {
  const { minLon, maxLon, minLat, maxLat } = CAMPUS_BOUNDS_BY_KEY[campus];
  const px = (lon - minLon) / (maxLon - minLon);
  const py = 1 - (lat - minLat) / (maxLat - minLat);
  return {
    x: (pad + px * (1 - pad * 2)) * w,
    y: (pad + py * (1 - pad * 2)) * h,
  };
}

/** 默认按中关村校区投影；新代码应优先使用 projectFor(campus, ...) */
export function project(lon: number, lat: number, w: number, h: number, pad = 0.07) {
  return projectFor("zhongguancun", lon, lat, w, h, pad);
}

/** 两点间近似步行距离（米）——等距近似，校园尺度足够 */
export function distanceMeters(a: CampusLocation, b: CampusLocation): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** 步行时间估算（分钟），按 1.25 m/s */
export function walkMinutes(a: CampusLocation, b: CampusLocation): number {
  return Math.max(1, Math.round(distanceMeters(a, b) / 1.25 / 60));
}

/* ============================================================
   物品标签
   Item.precautions 在真实数据中只有两种取值，直接作为标签来源。
   ============================================================ */

export const ITEM_TAGS = ["注意防潮", "轻拿轻放"] as const;
export type ItemTag = (typeof ITEM_TAGS)[number];

/** 物品类别（含「食物外卖」） */
export const ITEM_CATEGORIES = [
  "快递",
  "书籍",
  "学习资料",
  "文具",
  "日用品",
  "食物外卖",
  "衣物",
  "活动物资",
  "电子配件",
  "其他",
] as const;

/* ============================================================
   演示账号
   种子数据里的历史哈希为 pbkdf2_sha256$120000$<hex>；新注册账号使用 310000 次迭代，
   校验时按哈希自带的参数解析。演示用明文口令见 README。
   ============================================================ */

export const DEMO_STUDENT_ID = "2024000199";
export const DEMO_ADMIN_USERNAME = "admin_zyc";
export const DEMO_PASSWORD = "RucDemo!2026";
