"use client";

import { useMemo } from "react";
import { useSession } from "@/lib/auth";
import { findRegistryEntry } from "@/lib/auth-service";
import { getStudent, type Student } from "@/lib/campus";

/* ============================================================
   当前登录用户的账户上下文
   ------------------------------------------------------------
   桌面端「我的账户」「我的接力」等页面过去把学号写死成
   DEMO_STUDENT_ID，导致登录张奕驰却看到罗予安（S000199）。
   这里统一从会话里取当前登录者：
     · 学生       → 数据库里的 Student 记录
     · 管理员     → 管理员账号（不在 Student 表里）
     · 本地注册   → 前端阶段注册的账号
   ============================================================ */

export interface CurrentAccount {
  /** 学号（管理员为 username） */
  id: string;
  /** 姓名 */
  name: string;
  /** 角色 */
  role: "student" | "admin";
  /** 学生记录；管理员没有 */
  student: Student | null;
  /** 学生账户状态 */
  status: string;
}

export function useCurrentAccount(): CurrentAccount | null {
  const { user, ready } = useSession();

  return useMemo(() => {
    if (!ready || !user) return null;

    /* 管理员：不在 Student 表里，用账号本身 */
    if (user.role === "admin") {
      return {
        id: user.id,
        name: user.name,
        role: "admin" as const,
        student: null,
        status: "ACTIVE",
      };
    }

    /* 数据库里的学生 */
    const student = getStudent(user.id);
    if (student) {
      return {
        id: student.id,
        name: student.name,
        role: "student" as const,
        student,
        status: student.status,
      };
    }

    /* 前端阶段本地注册的账号（不在数据库快照里） */
    const local = findRegistryEntry(user.id);
    if (local) {
      return {
        id: local.id,
        name: local.name,
        role: "student" as const,
        student: null,
        status: "ACTIVE",
      };
    }

    /* 会话里有 id 但查无此人：仍然按会话显示，避免 404 */
    return {
      id: user.id,
      name: user.name,
      role: "student" as const,
      student: null,
      status: "ACTIVE",
    };
  }, [user, ready]);
}
