/**
 * 账号注销
 * ------------------------------------------------------------
 * 依据 framework/user-privacy/miniprogram-intro.md：
 *   隐私指引需包含「用户权益」板块，并说明用户可通过
 *   「通知开发者删除」路径撤回，开发者承诺收到通知后删除信息。
 *
 * 平台规则：
 *   · 注销后，本机保存的账号资料、登录态与个人信息立即清除
 *   · 账号存续期间产生且已完成的委托、接单、评价与信誉记录，
 *     属于「履行法定义务与处理历史纠纷」所需，按隐私指引的
 *     保存期限（2 年）保留，注销满 6 个月后由服务端删除或匿名化
 *   · 有进行中的委托、未处理的申诉或联系方式申请时，暂不能注销
 *
 * 小程序端有一份等价实现：miniprogram/utils/account-close.js
 * 两侧规则保持一致，改动请同步。
 */

const REGISTRY_KEY = "campus-relay.registry";
const OPS_KEY = "campus-relay.ops";

/* ---------- 注销前的状态检查 ---------- */

export interface CloseAccountBlocker {
  /** 阻塞原因（中文） */
  reason: string;
}

export interface CloseAccountState {
  /** 是否可以注销 */
  canClose: boolean;
  /** 阻塞项 */
  blockers: CloseAccountBlocker[];
  /** 进行中的委托数 */
  runningTasks: number;
  /** 未处理的申诉数 */
  pendingAppeals: number;
  /** 未处理的联系方式申请数 */
  pendingContacts: number;
}

/**
 * 检查某账号当前是否可以注销。
 *
 * @param studentId 用户主码
 */
export function checkCloseAccount(studentId?: string | null): CloseAccountState {
  const blockers: CloseAccountBlocker[] = [];
  if (!studentId) {
    return {
      canClose: true,
      blockers,
      runningTasks: 0,
      pendingAppeals: 0,
      pendingContacts: 0,
    };
  }
  if (typeof window === "undefined") {
    return {
      canClose: true,
      blockers,
      runningTasks: 0,
      pendingAppeals: 0,
      pendingContacts: 0,
    };
  }

  let runningTasks = 0;
  let pendingAppeals = 0;
  let pendingContacts = 0;

  try {
    const raw = window.localStorage.getItem(OPS_KEY);
    if (raw) {
      const ops = JSON.parse(raw) as {
        acceptances?: Record<string, { acceptorId?: string; endType?: string | null }>;
        submittedAppeals?: Record<string, { appellantId?: string; status?: string }>;
        contactRequests?: Record<string, { requesterId?: string; targetId?: string; status?: string }>;
      };

      /* 进行中的委托：接单未结束 */
      Object.values(ops.acceptances ?? {}).forEach((a) => {
        if (a.acceptorId === studentId && !a.endType) runningTasks += 1;
      });
      Object.values(ops.submittedAppeals ?? {}).forEach((ap) => {
        if (ap.appellantId === studentId && ap.status !== "RESOLVED") pendingAppeals += 1;
      });
      Object.values(ops.contactRequests ?? {}).forEach((r) => {
        if ((r.requesterId === studentId || r.targetId === studentId) && r.status === "PENDING") {
          pendingContacts += 1;
        }
      });
    }
  } catch {
    /* 数据损坏时按无阻塞处理 */
  }

  if (runningTasks > 0) {
    blockers.push({
      reason: `还有 ${runningTasks} 笔进行中的委托，请先完成或取消后再注销。`,
    });
  }
  if (pendingAppeals > 0) {
    blockers.push({
      reason: `还有 ${pendingAppeals} 条申诉等待处理，请等待管理员核实后再注销。`,
    });
  }
  if (pendingContacts > 0) {
    blockers.push({
      reason: `还有 ${pendingContacts} 条联系方式申请待处理，请先处理后再注销。`,
    });
  }

  return {
    canClose: blockers.length === 0,
    blockers,
    runningTasks,
    pendingAppeals,
    pendingContacts,
  };
}

/* ---------- 执行注销 ---------- */

export interface CloseAccountResult {
  ok: boolean;
  error?: string;
  /** 已清除的项目说明 */
  cleared?: string[];
}

/**
 * 执行注销。
 *
 * 清除内容：
 *   1. 本机注册表中的账号资料（含联系方式与密码哈希）
 *   2. 登录态
 *   3. 该账号在操作记录中的个人信息（评价内容、联系方式申请的消息等）
 *
 * 不清除（按保存期限保留，服务端到期后删除或匿名化）：
 *   已完成委托、接单记录、信誉流水 —— 这些是履约与争议追溯所需的记录
 */
export function closeAccount(studentId?: string | null): CloseAccountResult {
  if (typeof window === "undefined") {
    return { ok: false, error: "当前环境不支持注销操作" };
  }
  if (!studentId) {
    return { ok: false, error: "未登录" };
  }

  const state = checkCloseAccount(studentId);
  if (!state.canClose) {
    return { ok: false, error: state.blockers[0]?.reason ?? "当前状态不允许注销" };
  }

  const cleared: string[] = [];

  /* 1. 从本地注册表中移除账号资料 */
  try {
    const raw = window.localStorage.getItem(REGISTRY_KEY);
    if (raw) {
      const list = JSON.parse(raw) as { id: string }[];
      const next = list.filter((r) => r.id !== studentId);
      if (next.length !== list.length) {
        window.localStorage.setItem(REGISTRY_KEY, JSON.stringify(next));
        cleared.push("账号资料与联系方式");
      }
    }
  } catch {
    /* ignore */
  }

  /* 2. 清除该账号在操作记录里的个人信息 */
  try {
    const raw = window.localStorage.getItem(OPS_KEY);
    if (raw) {
      const ops = JSON.parse(raw) as Record<string, unknown>;
      let touched = false;

      /* 评价内容 —— 属于个人可撤回的信息 */
      const reviews = ops.reviews as Record<string, { reviewerId?: string; content?: string }> | undefined;
      if (reviews) {
        Object.keys(reviews).forEach((k) => {
          const r = reviews[k];
          if (r.reviewerId === studentId && r.content) {
            delete r.content;
            touched = true;
          }
        });
      }

      /* 联系方式申请里留言 */
      const reqs = ops.contactRequests as Record<string, { requesterId?: string; targetId?: string; message?: string }> | undefined;
      if (reqs) {
        Object.keys(reqs).forEach((k) => {
          const r = reqs[k];
          if (r.requesterId === studentId && r.message) {
            delete r.message;
            touched = true;
          }
        });
      }

      /* 申诉里补充的说明 */
      const appeals = ops.submittedAppeals as Record<string, { appellantId?: string; reason?: string; evidence?: string }> | undefined;
      if (appeals) {
        Object.keys(appeals).forEach((k) => {
          const a = appeals[k];
          if (a.appellantId === studentId) {
            if (a.evidence) delete a.evidence;
            touched = true;
          }
        });
      }

      if (touched) {
        window.localStorage.setItem(OPS_KEY, JSON.stringify(ops));
        cleared.push("评价内容、联系方式申请与申诉补充说明");
      }
    }
  } catch {
    /* ignore */
  }

  /* 3. 清除登录态 */
  try {
    window.localStorage.removeItem("campus-relay.session");
    cleared.push("登录态");
  } catch {
    /* ignore */
  }

  /* 4. 通知同标签页内的其他组件 */
  try {
    window.dispatchEvent(new Event("campus-relay:session"));
  } catch {
    /* ignore */
  }

  return { ok: true, cleared };
}
