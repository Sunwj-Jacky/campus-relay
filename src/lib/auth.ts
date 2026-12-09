"use client";

/* ============================================================
   前端认证模块 —— 与后端 MySQL 完全对齐的 PBKDF2 校验
   ------------------------------------------------------------
   哈希格式（与数据库 Student.password_hash / Administrator.password_hash 一致）：
       pbkdf2_sha256$<iterations>$<hex_salt>$<hex_digest>

   参数：HMAC-SHA256，310000 次迭代，盐为 16 字节随机值。
   本模块只负责「校验已有账号」和「生成新账号的哈希」，
   真正的会话签发与数据库写入将在后端接入后替换，
   调用方（AuthShell / Nav）的接口签名保持不变。
   ============================================================ */

import { useCallback, useSyncExternalStore } from "react";

/* ---------- 常量 ---------- */

const ALGO = "pbkdf2_sha256";
const ITERATIONS = 310000;
const KEY_BITS = 256;

/** localStorage 中的会话键 */
const SESSION_KEY = "campus-relay.session";

/** 同标签页内广播会话变化的自定义事件 */
const SESSION_EVENT = "campus-relay:session";

/* ---------- 类型 ---------- */

export interface AuthUser {
  id: string;
  name: string;
  /** 学生或管理员 */
  role: "student" | "admin";
  /**
   * 登录账号对应的主码。
   * 管理员账号在 Student 表中有一一对应的用户账户，
   * 登录后以这个主码参与发布 / 接单 / 收益 / 信誉等全部业务，
   * 管理员身份只是在此之上额外拥有申诉审理权限。
   */
  studentId?: string;
  /** 联系方式（注册时填写） */
  contact?: string;
}

export interface AuthSession {
  user: AuthUser;
  /** 登录时间戳（ms） */
  issuedAt: number;
}

export type AuthResult =
  | { ok: true; user: AuthUser }
  | { ok: false; error: string };

/* ---------- 底层工具 ---------- */

/** 十六进制字符串 → Uint8Array */
function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return out;
}

/** Uint8Array → 十六进制字符串 */
function bytesToHex(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) {
    s += bytes[i].toString(16).padStart(2, "0");
  }
  return s;
}

/** 解析存储的哈希串 */
export function parseHash(stored: string): {
  iterations: number;
  salt: Uint8Array;
  digest: Uint8Array;
} | null {
  const parts = stored.split("$");
  if (parts.length !== 4) return null;
  const [algo, iters, saltHex, digestHex] = parts;
  if (algo !== ALGO) return null;
  const iterations = parseInt(iters, 10);
  if (!Number.isFinite(iterations) || iterations <= 0) return null;
  try {
    return {
      iterations,
      salt: hexToBytes(saltHex),
      digest: hexToBytes(digestHex),
    };
  } catch {
    return null;
  }
}

/**
 * 计算 PBKDF2-SHA256 摘要。
 * 用 Web Crypto 的 deriveBits，与 Python hashlib.pbkdf2_hmac 完全等价。
 */
async function deriveBits(
  password: string,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt as unknown as BufferSource,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    KEY_BITS,
  );
  return new Uint8Array(bits);
}

/** 恒定时间比较，避免时序侧信道 */
function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

/**
 * 校验密码。
 * @returns true 表示密码正确
 */
export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const parsed = parseHash(storedHash);
  if (!parsed) return false;
  const computed = await deriveBits(password, parsed.salt, parsed.iterations);
  return timingSafeEqual(computed, parsed.digest);
}

/**
 * 生成新密码的哈希，格式与数据库一致。
 * 供「注册」使用 —— 后端接入后这一步会移到服务端。
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const digest = await deriveBits(password, salt, ITERATIONS);
  return `${ALGO}$${ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(digest)}`;
}

/* ---------- 密码强度校验 ---------- */

export interface PasswordRule {
  ok: boolean;
  msg: string;
}

/**
 * 密码规则（与后端校验保持一致）
 * 至少 8 位，且包含字母与数字
 */
export function checkPasswordStrength(pwd: string): PasswordRule {
  if (pwd.length < 8) return { ok: false, msg: "密码至少 8 位" };
  if (!/[a-zA-Z]/.test(pwd)) return { ok: false, msg: "密码需包含字母" };
  if (!/\d/.test(pwd)) return { ok: false, msg: "密码需包含数字" };
  return { ok: true, msg: "强度合格" };
}

/**
 * 学号格式校验。
 *
 * 学号是平台唯一的账户主码：10 位数字字符串（如 2024201578）。
 * 用户名允许重名，学号必须唯一。
 * 学号只用于登录、身份核验与必要的账户管理，不会向其他用户公开展示。
 */
export function checkStudentNo(id: string): PasswordRule {
  const v = id.trim();
  if (!v) return { ok: false, msg: "请填写学号" };
  if (!/^\d{10}$/.test(v)) {
    return { ok: false, msg: "学号应为 10 位数字，如 2024201578" };
  }
  return { ok: true, msg: "格式正确" };
}

/* ---------- 会话存取 ---------- */

/**
 * 会话兼容迁移：
 * 学号改制前的旧会话使用 S000001 形式的编号，读取时自动换算为
 * 10 位学号并写回，避免旧浏览器会话显示不到对应账户。
 */
function normalizeSession(parsed: AuthSession | null): AuthSession | null {
  if (!parsed?.user?.id) return null;
  const u = parsed.user;
  const m = /^S(\d{6})$/.exec(u.studentId || u.id);
  if (!m) return parsed;
  const sid = `2024${m[1]}`;
  const fixed: AuthSession = {
    ...parsed,
    user: {
      ...u,
      studentId: sid,
      /* 管理员会话 id 是 admin_xxx，保持不变；学生 id 即学号 */
      id: u.role === "admin" ? u.id : sid,
    },
  };
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(fixed));
  } catch {
    /* ignore */
  }
  return fixed;
}

/** 读取当前会话 */
export function readSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return normalizeSession(JSON.parse(raw) as AuthSession);
  } catch {
    return null;
  }
}

/**
 * 缓存最后一次的会话对象。
 * useSyncExternalStore 要求 getSnapshot 在未变化时返回同一个引用，
 * 否则会陷入无限重渲染。
 */
let sessionCache: AuthSession | null = null;
let sessionCacheRaw: string | null = null;

/** 写入会话 */
export function writeSession(user: AuthUser): void {
  if (typeof window === "undefined") return;
  const session: AuthSession = { user, issuedAt: Date.now() };
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    /* 隐私模式下 localStorage 不可用时静默降级 */
  }
  sessionCacheRaw = null;
  sessionCache = null;
}
/** 清除会话 */
export function clearSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
  sessionCacheRaw = null;
  sessionCache = null;
}

/* ---------- React Hook ---------- */

/**
 * 订阅 localStorage 中的会话状态。
 *
 * 用 useSyncExternalStore 而不是 useEffect + setState：
 * 前者由 React 直接管理外部数据订阅，避免在 effect 里同步 setState
 * 造成的额外渲染。
 */
function subscribeSession(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  // 同标签页内的写入不会触发 storage 事件，用自定义事件补上
  window.addEventListener(SESSION_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(SESSION_EVENT, cb);
  };
}

/**
 * 读取会话快照（带引用缓存）。
 * useSyncExternalStore 要求在数据未变化时返回同一个引用，
 * 否则 React 会认为数据一直在变，导致无限重渲染。
 */
function getSessionSnapshot(): AuthSession | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
  if (raw === sessionCacheRaw) return sessionCache;
  sessionCacheRaw = raw;
  if (!raw) {
    sessionCache = null;
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as AuthSession;
    sessionCache = normalizeSession(parsed);
  } catch {
    sessionCache = null;
  }
  return sessionCache;
}

/** 读取客户端快照 */
function getServerSnapshot(): AuthSession | null {
  return null;
}

/**
 * 会话状态 Hook。
 * 组件挂载时读取会话，并监听 storage 事件实现多标签页同步。
 */
export function useSession() {
  const session = useSyncExternalStore(
    subscribeSession,
    getSessionSnapshot,
    getServerSnapshot,
  );

  const login = useCallback((user: AuthUser) => {
    writeSession(user);
    // 通知同标签页内的其他组件
    window.dispatchEvent(new Event(SESSION_EVENT));
  }, []);

  const logout = useCallback(() => {
    clearSession();
    window.dispatchEvent(new Event(SESSION_EVENT));
  }, []);

  return {
    session,
    user: session?.user ?? null,
    ready: true,
    login,
    logout,
  };
}
