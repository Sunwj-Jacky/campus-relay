"use client";

import { useMemo } from "react";
import { useSession } from "@/lib/auth";
import { findRegistryEntry } from "@/lib/auth-service";
import { getAdmin, getStudent, type Student } from "@/lib/campus";

/* ============================================================
   当前登录用户的账户上下文
   ------------------------------------------------------------
   桌面端「我的账户」「我的接力」等页面过去把主码写死成
   DEMO_STUDENT_ID，导致登录张奕驰却看到罗予安（2024000199）。
   这里统一从会话里取当前登录者：

     · 学生       → 数据库里的 Student 记录
     · 管理员     → 通过 Administrator.student_id 关联到的
                    用户账户 —— 管理员也是普通人，同样拥有
                    累计接单报酬、信誉，可以发布委托和接单
     · 本地注册   → 前端阶段注册的账号

   业务操作一律使用 studentId（用户主码）作为身份，
   管理权限则由 role === "admin" 单独判断。
   ============================================================ */

export interface CurrentAccount {
  /** 登录账号 id（管理员为 username，学生为主码） */
  id: string;
  /** 参与业务的用户主码 */
  studentId: string;
  /** 姓名 */
  name: string;
  /** 角色 */
  role: "student" | "admin";
  /** 学生记录；本地注册账号可能为 null */
  student: Student | null;
  /** 账户状态 */
  status: string;
}

export function useCurrentAccount(): CurrentAccount | null {
  const { user, ready } = useSession();

  return useMemo(() => {
    if (!ready || !user) return null;

    /* 管理员：通过 student_id 外键关联到自己的学生账户 */
    if (user.role === "admin") {
      const admin = getAdmin(user.id);
      const sid = user.studentId ?? admin?.studentId;
      const student = sid ? getStudent(sid) : undefined;

      if (student) {
        return {
          id: user.id,
          studentId: student.id,
          name: student.name,
          role: "admin" as const,
          student,
          status: student.status,
        };
      }

      /* 还没关联学生账户：退回到账号本身 */
      return {
        id: user.id,
        studentId: sid ?? user.id,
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
        studentId: student.id,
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
        studentId: local.id,
        name: local.name,
        role: "student" as const,
        /* 合成一条 Student 记录，好让资料页 / 收益页也能正常显示 */
        student: {
          id: local.id,
          name: local.name,
          registeredAt: local.registeredAt,
          status: "ACTIVE",
          balance: 0,
          frozen: 0,
          score: 0,
          publishedCount: 0,
          acceptedCount: 0,
          completedCount: 0,
          contact: local.contact,
          passwordHash: local.passwordHash,
        },
        status: "ACTIVE",
      };
    }

    /* 会话里有 id 但查无此人：仍然按会话显示，避免 404 */
    return {
      id: user.id,
      studentId: user.id,
      name: user.name,
      role: "student" as const,
      student: null,
      status: "ACTIVE",
    };
  }, [user, ready]);
}
