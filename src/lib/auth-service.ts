"use client";

/* ============================================================
   认证服务层 —— 账号校验与注册
   ------------------------------------------------------------
   数据来源：src/lib/data/students.json 与 admins.json
   （已注入与 MySQL 完全一致的 PBKDF2 哈希）

   后端接入时的替换点：
   - login() 里的哈希比对 → 服务端 SELECT + 校验
   - register() 里的写入 → 服务端 INSERT
   - 会话签发 → 服务端下发 HttpOnly Cookie
   接口签名保持不变，调用方无需改动。
   ============================================================ */

import {
  ADMINS,
  getAdmin,
  getStudent,
  STUDENTS,
  type Admin,
  type Student,
} from "@/lib/campus";
import {
  checkPasswordStrength,
  checkStudentNo,
  hashPassword,
  verifyPassword,
  type AuthUser,
} from "@/lib/auth";

export type { AuthUser };

/** 账号来源：学生表 or 管理员表 */
export interface AccountRecord {
  id: string;
  name: string;
  role: "student" | "admin";
  passwordHash: string;
  status?: string;
  /**
   * 参与业务的主码。
   * 管理员通过 Administrator.student_id 关联到自己的用户账户，
   * 因此登录后同样可以发布委托、接单、拥有收益与信誉。
   */
  studentId?: string;
  /** 联系方式（注册时填写） */
  contact?: string;
}

/**
 * 在学生表和管理员表中查找账号。
 * 登录统一使用学号：学生按 Student.student_id 查找，
 * 管理员按 Administrator.student_id（关联学号）查找。
 * 管理员用户名仅作为兼容入口保留。
 */
export function findAccount(loginId: string): AccountRecord | null {
  const id = loginId.trim();
  if (!id) return null;

  // 管理员：优先按关联学号查找，兼容旧的 admin_xxx 用户名
  const admin: Admin | undefined =
    ADMINS.find((a) => a.studentId === id) ?? getAdmin(id);
  if (admin?.passwordHash) {
    return {
      id: admin.username,
      name: admin.name,
      role: "admin",
      passwordHash: admin.passwordHash,
      studentId: admin.studentId,
    };
  }

  // 数据库里的学生（学号）
  const student: Student | undefined = getStudent(id);
  if (student?.passwordHash) {
    return {
      id: student.id,
      name: student.name,
      role: "student",
      passwordHash: student.passwordHash,
      studentId: student.id,
      status: student.status,
      contact: student.contact,
    };
  }

  // 本地注册的账号（前端阶段，id 即学号）
  const local = readRegistry().find((r) => r.id === id);
  if (local) {
    return {
      id: local.id,
      name: local.name,
      role: "student",
      passwordHash: local.passwordHash,
      studentId: local.id,
      contact: local.contact,
    };
  }

  return null;
}

/**
 * 登录校验（学号 + 密码）。
 * @returns 成功返回用户信息，失败返回中文错误提示
 */
export async function login(
  loginId: string,
  password: string,
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  const id = loginId.trim();
  if (!id) return { ok: false, error: "请输入学号" };
  if (!password) return { ok: false, error: "请输入密码" };

  /* 登录口只接受 10 位数学号 */
  if (!/^\d{10}$/.test(id)) {
    return { ok: false, error: "学号应为 10 位数字，请检查后重试" };
  }

  const account = findAccount(id);
  if (!account) {
    // 不区分「账号不存在」与「密码错误」，避免账号枚举
    return { ok: false, error: "学号或密码不正确" };
  }

  // 账号被禁用
  if (account.status && account.status !== "ACTIVE") {
    return { ok: false, error: "该账号已被停用，请联系管理员" };
  }

  const valid = await verifyPassword(password, account.passwordHash);
  if (!valid) {
    return { ok: false, error: "学号或密码不正确" };
  }

  return {
    ok: true,
    user: {
      id: account.id,
      name: account.name,
      role: account.role,
      studentId: account.studentId,
      contact: account.contact,
    },
  };
}

/**
 * 注册。
 *
 * 注册需要填写：
 *   · 用户名（显示名，允许重名）
 *   · 学号（10 位数字，唯一，作为账户主码与登录名）
 *   · 联系方式（微信号 / 手机号），用于私下联系
 * 学号重复时直接提示「该学号已注册」。
 *
 * 前端阶段：校验规则 + 生成哈希，存入 localStorage 的注册表。
 * 后端接入后：改为提交服务端，由服务端 INSERT 并签发会话。
 */
export interface RegisterInput {
  /** 用户名（显示名，允许重名） */
  name: string;
  /** 学号（10 位数字，唯一，登录用） */
  studentNo: string;
  /** 联系方式（微信号 / 手机号） */
  contact: string;
  password: string;
  confirmPassword: string;
}

const REGISTRY_KEY = "campus-relay.registry";

interface RegistryEntry {
  id: string;
  name: string;
  contact: string;
  passwordHash: string;
  registeredAt: string;
}

/** 读取本地注册表 */
function readRegistry(): RegistryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(REGISTRY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** 查询本地注册的账号（前端阶段新注册的学生） */
export function findRegistryEntry(id: string): RegistryEntry | null {
  if (!id) return null;
  return readRegistry().find((r) => r.id === id) ?? null;
}

/** 写入本地注册表 */
function writeRegistry(list: RegistryEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REGISTRY_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export async function register(
  input: RegisterInput,
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  const name = input.name.trim();
  const studentNo = input.studentNo.trim();
  const contact = input.contact.trim();

  if (!name) return { ok: false, error: "请输入用户名" };
  if (name.length > 20) return { ok: false, error: "用户名过长" };

  /* 学号必填、格式与唯一性 —— 学号是账户主码，也是登录名 */
  const noCheck = checkStudentNo(studentNo);
  if (!noCheck.ok) return { ok: false, error: noCheck.msg };

  const taken =
    STUDENTS.some((s) => s.id === studentNo) ||
    ADMINS.some((a) => a.studentId === studentNo) ||
    readRegistry().some((r) => r.id === studentNo);
  if (taken) return { ok: false, error: "该学号已注册，请直接登录" };

  /* 联系方式必填 —— 之后才能私下联系 */
  if (!contact) return { ok: false, error: "请填写联系方式（微信号或手机号）" };
  if (contact.length > 40) return { ok: false, error: "联系方式过长" };

  if (input.password !== input.confirmPassword) {
    return { ok: false, error: "两次输入的密码不一致" };
  }

  const pwdCheck = checkPasswordStrength(input.password);
  if (!pwdCheck.ok) return { ok: false, error: pwdCheck.msg };

  const passwordHash = await hashPassword(input.password);
  const list = readRegistry();

  list.push({
    id: studentNo,
    name,
    contact,
    passwordHash,
    registeredAt: new Date().toISOString(),
  });
  writeRegistry(list);

  return {
    ok: true,
    user: { id: studentNo, name, role: "student", studentId: studentNo, contact },
  };
}

/** 统计信息，用于「我的账户」页展示 */
export function authStats() {
  return {
    students: STUDENTS.length,
    admins: ADMINS.length,
    localRegistered: readRegistry().length,
  };
}
