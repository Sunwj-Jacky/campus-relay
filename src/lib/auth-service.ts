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
  checkStudentId,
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
}

/**
 * 在学生表和管理员表中查找账号。
 * 管理员账号用 username，学生账号用 student_id。
 */
export function findAccount(loginId: string): AccountRecord | null {
  const id = loginId.trim();
  if (!id) return null;

  // 管理员（admin_xxx 形式）
  const admin: Admin | undefined = getAdmin(id);
  if (admin?.passwordHash) {
    return {
      id: admin.username,
      name: admin.name,
      role: "admin",
      passwordHash: admin.passwordHash,
    };
  }

  // 学生（学号 S + 6 位）
  const student: Student | undefined = getStudent(id);
  if (student?.passwordHash) {
    return {
      id: student.id,
      name: student.name,
      role: "student",
      passwordHash: student.passwordHash,
      status: student.status,
    };
  }

  // 本地注册的账号（前端阶段）
  const local = readRegistry().find((r) => r.id === id);
  if (local) {
    return {
      id: local.id,
      name: local.name,
      role: "student",
      passwordHash: local.passwordHash,
    };
  }

  return null;
}

/**
 * 登录校验。
 * @returns 成功返回用户信息，失败返回中文错误提示
 */
export async function login(
  loginId: string,
  password: string,
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  const id = loginId.trim();
  if (!id) return { ok: false, error: "请输入账号" };
  if (!password) return { ok: false, error: "请输入密码" };

  const account = findAccount(id);
  if (!account) {
    // 不区分「账号不存在」与「密码错误」，避免账号枚举
    return { ok: false, error: "账号或密码不正确" };
  }

  // 账号被禁用
  if (account.status && account.status !== "ACTIVE") {
    return { ok: false, error: "该账号已被停用，请联系管理员" };
  }

  const valid = await verifyPassword(password, account.passwordHash);
  if (!valid) {
    return { ok: false, error: "账号或密码不正确" };
  }

  return {
    ok: true,
    user: { id: account.id, name: account.name, role: account.role },
  };
}

/**
 * 注册。
 *
 * 前端阶段：校验规则 + 生成哈希，存入 localStorage 的注册表。
 * 后端接入后：改为提交服务端，由服务端 INSERT 并签发会话。
 */
export interface RegisterInput {
  name: string;
  studentId: string;
  password: string;
  confirmPassword: string;
}

const REGISTRY_KEY = "campus-relay.registry";

interface RegistryEntry {
  id: string;
  name: string;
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
  const studentId = input.studentId.trim().toUpperCase();

  if (!name) return { ok: false, error: "请输入姓名" };
  if (name.length > 20) return { ok: false, error: "姓名过长" };

  const idCheck = checkStudentId(studentId);
  if (!idCheck.ok) return { ok: false, error: idCheck.msg };

  if (input.password !== input.confirmPassword) {
    return { ok: false, error: "两次输入的密码不一致" };
  }

  const pwdCheck = checkPasswordStrength(input.password);
  if (!pwdCheck.ok) return { ok: false, error: pwdCheck.msg };

  // 学号已被占用（既有数据 + 本地注册表）
  if (getStudent(studentId) || readRegistry().some((r) => r.id === studentId)) {
    return { ok: false, error: "该学号已注册，请直接登录" };
  }

  const passwordHash = await hashPassword(input.password);
  const list = readRegistry();
  list.push({
    id: studentId,
    name,
    passwordHash,
    registeredAt: new Date().toISOString(),
  });
  writeRegistry(list);

  return { ok: true, user: { id: studentId, name, role: "student" } };
}

/** 统计信息，用于「我的账户」页展示 */
export function authStats() {
  return {
    students: STUDENTS.length,
    admins: ADMINS.length,
    localRegistered: readRegistry().length,
  };
}
