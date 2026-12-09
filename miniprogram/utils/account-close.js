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
 * Web 端等价实现：src/lib/account-close.ts
 * 两侧规则保持一致，改动请同步。
 */
const storage = require("./storage");
const { KEYS } = require("./storage");
const { logout } = require("./session");
/**
 * 检查某账号当前是否可以注销。
 * @param studentId 学号（账户主码）
 * @returns { canClose, blockers, runningTasks, pendingAppeals, pendingContacts }
 */
function checkCloseAccount(studentId) {
    const blockers = [];
    if (!studentId) {
        return {
            canClose: true,
            blockers: blockers,
            runningTasks: 0,
            pendingAppeals: 0,
            pendingContacts: 0,
        };
    }
    const state = storage.get(KEYS.ops, null) || {};
    let runningTasks = 0;
    let pendingAppeals = 0;
    let pendingContacts = 0;
    /* 进行中的委托：接单未结束 */
    const acceptances = state.acceptances || {};
    Object.keys(acceptances).forEach((k) => {
        const a = acceptances[k];
        if (a.acceptorId === studentId && !a.endType)
            runningTasks += 1;
    });
    /* 未处理的申诉 */
    const appeals = state.submittedAppeals || {};
    Object.keys(appeals).forEach((k) => {
        const ap = appeals[k];
        if (ap.appellantId === studentId && ap.status !== "RESOLVED")
            pendingAppeals += 1;
    });
    /* 未处理的联系方式申请 */
    const reqs = state.contactRequests || {};
    Object.keys(reqs).forEach((k) => {
        const r = reqs[k];
        if ((r.requesterId === studentId || r.targetId === studentId) && r.status === "PENDING")
            pendingContacts += 1;
    });
    if (runningTasks > 0) {
        blockers.push({
            reason: "还有 " + runningTasks + " 笔进行中的委托，请先完成或取消后再注销。",
        });
    }
    if (pendingAppeals > 0) {
        blockers.push({
            reason: "还有 " + pendingAppeals + " 条申诉等待处理，请等待管理员核实后再注销。",
        });
    }
    if (pendingContacts > 0) {
        blockers.push({
            reason: "还有 " + pendingContacts + " 条联系方式申请待处理，请先处理后再注销。",
        });
    }
    return {
        canClose: blockers.length === 0,
        blockers: blockers,
        runningTasks: runningTasks,
        pendingAppeals: pendingAppeals,
        pendingContacts: pendingContacts,
    };
}
/**
 * 执行注销。
 * 清除：账号资料、登录态、评价内容、联系方式申请留言、申诉补充说明。
 * 保留：已完成委托、接单记录、信誉流水（按保存期限由服务端处理）。
 */
function closeAccount(studentId) {
    if (!studentId) {
        return { ok: false, error: "未登录" };
    }
    const state = checkCloseAccount(studentId);
    if (!state.canClose) {
        return { ok: false, error: state.blockers[0].reason };
    }
    const cleared = [];
    /* 1. 从本地档案表移除账号资料
       （档案表以「学号」为 key，这里按 id 反查兜底） */
    const profiles = storage.get(KEYS.registry, {}) || {};
    const nameKey = Object.keys(profiles).find((k) => profiles[k].id === studentId);
    if (nameKey) {
        const next = {};
        Object.keys(profiles).forEach((k) => {
            if (k !== nameKey)
                next[k] = profiles[k];
        });
        storage.set(KEYS.registry, next);
        cleared.push("账号资料与联系方式");
    }
    /* 2. 清除该账号在操作记录里的个人信息 */
    const ops = storage.get(KEYS.ops, null);
    if (ops) {
        let touched = false;
        /* 评价内容 */
        const reviews = ops.reviews || {};
        Object.keys(reviews).forEach((k) => {
            const r = reviews[k];
            if (r.reviewerId === studentId && r.content) {
                delete r.content;
                touched = true;
            }
        });
        /* 联系方式申请留言 */
        const reqs = ops.contactRequests || {};
        Object.keys(reqs).forEach((k) => {
            const r = reqs[k];
            if (r.requesterId === studentId && r.message) {
                delete r.message;
                touched = true;
            }
        });
        /* 申诉补充说明 */
        const appeals = ops.submittedAppeals || {};
        Object.keys(appeals).forEach((k) => {
            const a = appeals[k];
            if (a.appellantId === studentId && a.evidence) {
                delete a.evidence;
                touched = true;
            }
        });
        if (touched) {
            storage.set(KEYS.ops, ops);
            cleared.push("评价内容、联系方式申请与申诉补充说明");
        }
    }
    /* 3. 清除登录态 */
    logout();
    cleared.push("登录态");
    return { ok: true, cleared: cleared };
}
module.exports = {
    checkCloseAccount,
    closeAccount,
};
