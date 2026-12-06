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

/** Appeal.status */
export type AppealStatus = "PENDING" | "APPROVED" | "REJECTED" | "PENDING_COMPENSATION";

/** Transaction.transaction_type */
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
  AGENT_WITHDRAW: "代理人撤回",
  PUBLISHER_CANCEL: "委托人取消",
  TIMEOUT: "超时",
  ADMIN_TERMINATE: "管理员终止",
};

export const RATING_LABEL: Record<Rating, string> = {
  GOOD: "好评",
  NEUTRAL: "中评",
  BAD: "差评",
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
}

/* ============================================================
   数据
   ============================================================ */

export const LOCATIONS = LOCATIONS_RAW as CampusLocation[];
export const ZONES = ZONES_RAW as Zone[];
export const TASKS = TASKS_RAW as RelayTask[];
export const ACCEPTANCES = ACCEPTANCES_RAW as Acceptance[];
export const STUDENTS = STUDENTS_RAW as Student[];
export const REVIEWS = REVIEWS_RAW as Record<string, Review>;
export const APPEALS = APPEALS_RAW as Appeal[];
export const TRANSACTIONS = TRANSACTIONS_RAW as Transaction[];
export const ADMINS = ADMINS_RAW as Admin[];
export const CREDITS = CREDITS_RAW as Record<string, number>;
export const BALANCES = BALANCES_RAW as Record<string, { balance: number; frozen: number }>;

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

/** 按管理员用户名查找（登录用） */
export function getAdmin(username?: string | null): Admin | undefined {
  if (!username) return undefined;
  return ADMINS.find((a) => a.username === username);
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

/** 某学生发布的单 */
export function tasksOf(studentId: string): RelayTask[] {
  return TASKS.filter((t) => t.publisherId === studentId);
}

/** 站点实时待接单（OPEN 且未过期） */
export const OPEN_TASKS = TASKS.filter((t) => t.status === "OPEN");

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

/** 地点搜索（名称 + 别名 + 类型） */
export function searchLocations(q: string): CampusLocation[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  const scored: { loc: CampusLocation; score: number }[] = [];
  for (const l of LOCATIONS) {
    let score = 0;
    const name = l.name.toLowerCase();
    if (name.includes(s)) score += 100 - name.indexOf(s);
    for (const a of l.aliases) {
      const al = a.toLowerCase();
      if (al.includes(s)) score += 60 - al.indexOf(s);
    }
    if (l.type.includes(s)) score += 25;
    if (l.desc && l.desc.toLowerCase().includes(s)) score += 10;
    if (score > 0) scored.push({ loc: l, score });
  }
  return scored.sort((a, b) => b.score - a.score).map((x) => x.loc);
}

/** 地点类型分组统计 */
export function locationTypeStats() {
  const m = new Map<string, number>();
  for (const l of LOCATIONS) m.set(l.type, (m.get(l.type) || 0) + 1);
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

export function project(lon: number, lat: number, w: number, h: number, pad = 0.07) {
  const { minLon, maxLon, minLat, maxLat } = CAMPUS_BOUNDS;
  const px = (lon - minLon) / (maxLon - minLon);
  const py = 1 - (lat - minLat) / (maxLat - minLat);
  return {
    x: (pad + px * (1 - pad * 2)) * w,
    y: (pad + py * (1 - pad * 2)) * h,
  };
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

/** 物品类别（真实 Item.category 的取值集合） */
export const ITEM_CATEGORIES = [
  "快递",
  "书籍",
  "学习资料",
  "文具",
  "日用品",
  "衣物",
  "活动物资",
  "电子配件",
  "其他",
] as const;

/* ============================================================
   演示账号
   数据源中的密码 hash 为 pbkdf2_sha256$120000$<hex>，演示用明文口令见 README。
   ============================================================ */

export const DEMO_STUDENT_ID = "S000199";
export const DEMO_ADMIN_USERNAME = "admin_zyc";
export const DEMO_PASSWORD = "RucDemo!2026";
