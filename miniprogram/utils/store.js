/**
* 业务状态（一）—— 委托 / 接单 / 凭证 / 确认
* ------------------------------------------------------------
* 与 Web 端 src/lib/live-ops.ts 行为一致，但：
*   1. 存储换成 wx.storage（storage.js）
*   2. **不含预置订单数据** —— 所有委托由用户在小程序里创建
*   3. 后端接入后，本文件的读写替换为接口调用即可，页面调用签名不变
*
* 规则要点（与 Web 端完全相同）：
*   · 一单至多一个接单人
*   · 接单人主动退出 → 信誉分 −5
*   · 发布人接单后取消 → 信誉分 −5
*   · 双方都确认 → 订单完成，接单人报酬 +N，信誉分 +2
*   · 超时未完成 → 接单人 −5
*/
const storage = require("./storage");
const { KEYS } = require("./storage");
const { pushNotification, noteCreditScore, nowStamp } = require("./notifications");
const { CREDIT_BASE_SCORE } = require("./config");
/* ---------- 底层存取 ---------- */
/** 空状态 */
function emptyState() {
    return {
        tasks: {},
        acceptances: {},
        reviews: {},
        topUps: {},
        contactRequests: {},
        submittedAppeals: {},
        appeals: {},
        creditAdjustments: {},
        earnings: {},
        creditDeltas: {},
        timeouts: {},
        deadlineWarned: {},
        seq: 1,
    };
}
let cache = null;
let cacheRaw = null;
function readState() {
    const raw = storage.get(KEYS.ops, null);
    const rawStr = raw ? JSON.stringify(raw) : null;
    if (rawStr === cacheRaw && cache)
        return cache;
    const base = raw && typeof raw === "object" ? raw : emptyState();
    const state = {
        tasks: base.tasks || {},
        acceptances: base.acceptances || {},
        reviews: base.reviews || {},
        topUps: base.topUps || {},
        contactRequests: base.contactRequests || {},
        submittedAppeals: base.submittedAppeals || {},
        appeals: base.appeals || {},
        creditAdjustments: base.creditAdjustments || {},
        earnings: base.earnings || {},
        creditDeltas: base.creditDeltas || {},
        timeouts: base.timeouts || {},
        deadlineWarned: base.deadlineWarned || {},
        seq: base.seq || 1,
    };
    cacheRaw = rawStr;
    cache = state;
    return cache;
}
function writeState(next) {
    storage.set(KEYS.ops, next);
    cache = next;
    cacheRaw = JSON.stringify(next);
}
/** 生成一个新的本地 id（负数，避免与服务端 id 冲突） */
function nextId(state) {
    const n = (state.seq || 1) + 1;
    return { id: -n, seq: n };
}
/* ---------- 文案辅助 ---------- */
/** 单号 */
function codeOf(taskId) {
    /* 本地演示任务用负数 id 避开数据库自增；展示时取绝对值 */
    return "CR—" + String(Math.abs(taskId)).padStart(6, "0");
}
/** 用户显示名
 *  档案表以「学号」为 key，业务数据里存的也是学号，
 *  这里优先直取，找不到时按 id 反查（再找不到就退回学号本身）。 */
function nameOf(profiles, studentId) {
    if (!studentId)
        return "对方";
    if (!profiles)
        return studentId;
    const byKey = profiles[studentId];
    if (byKey && byKey.name)
        return byKey.name;
    const key = Object.keys(profiles).find((k) => profiles[k].id === studentId);
    return (key && profiles[key].name) || studentId;
}
/* ============================================================
   委托
   ============================================================ */
/** 创建委托 */
function createTask(input) {
    const state = readState();
    const { id, seq } = nextId(state);
    const task = {
        id: id,
        title: input.title,
        campus: input.campus === "tongzhou" ? "tongzhou" : "zhongguancun",
        category: input.category,
        reward: Number(input.reward) || 0,
        pickupId: input.pickupId,
        pickupDetail: input.pickupDetail || "",
        deliveryId: input.deliveryId,
        deliveryDetail: input.deliveryDetail || "",
        deadline: input.deadline,
        items: input.items || [],
        tags: input.tags || [],
        publisherId: input.publisherId,
        status: "OPEN",
        createdAt: nowStamp(),
    };
    writeState(Object.assign(Object.assign({}, state), { seq: seq, tasks: Object.assign(Object.assign({}, state.tasks), { [String(id)]: task }) }));
    return task;
}
/** 全部委托 */
function listTasks() {
    const state = readState();
    return Object.keys(state.tasks)
        .map((k) => state.tasks[k])
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}
/** 某单 */
function getTask(taskId) {
    const state = readState();
    return state.tasks[String(taskId)] || null;
}
/** 某单的接单记录 */
function acceptanceOf(taskId) {
    const state = readState();
    return state.acceptances[String(taskId)] || null;
}
/* ============================================================
   接单
   ============================================================ */
/** 接下这一单 */
function acceptTask(taskId, acceptorId, profiles) {
    const state = readState();
    const key = String(taskId);
    const existing = state.acceptances[key];
    /* 只有「仍然有效」的接单才锁定订单；已退出/已结束的接单不再占用 */
    if (existing && !existing.endType) {
        if (existing.acceptorId === acceptorId) {
            return { ok: true, acceptance: existing };
        }
        return { ok: false, error: "这一单已被他人接走，不能重复接单" };
    }
    const task = state.tasks[key];
    if (task && task.status && task.status !== "OPEN") {
        return { ok: false, error: "这一单当前不可接单" };
    }
    if (task && task.deadline) {
        const dl = new Date(task.deadline.replace(" ", "T")).getTime();
        if (dl && dl <= Date.now()) {
            return { ok: false, error: "这一单已经超过截止时间，无法接单" };
        }
    }
    const acceptance = {
        id: -(Date.now() % 100000),
        taskId: taskId,
        acceptorId: acceptorId,
        acceptedAt: nowStamp(),
        pickedUpAt: "",
        acceptorConfirmedAt: "",
        publisherConfirmedAt: "",
        endedAt: "",
        endType: "",
        endReason: "",
        evidence: [],
    };
    writeState(Object.assign(Object.assign({}, state), { acceptances: Object.assign(Object.assign({}, state.acceptances), { [key]: acceptance }) }));
    if (task && task.publisherId && task.publisherId !== acceptorId) {
        pushNotification({
            kind: "TASK_ACCEPTED",
            userId: task.publisherId,
            taskId: taskId,
            title: nameOf(profiles, acceptorId) + " 接了你的委托",
            body: codeOf(taskId) + " · " + task.title + " —— 已锁定给该接单人。",
            actorId: acceptorId,
        });
    }
    pushNotification({
        kind: "TASK_ACCEPTED_SELF",
        userId: acceptorId,
        taskId: taskId,
        title: "接单成功",
        body: codeOf(taskId) +
            " · " +
            (task ? task.title : "") +
            " —— 这一单已锁定给你，请在截止时间前完成并上传凭证。",
        actorId: acceptorId,
    });
    return { ok: true, acceptance: acceptance };
}
/** 发布人释放接单 */
function releaseAcceptor(taskId, publisherId, profiles) {
    const state = readState();
    const key = String(taskId);
    const acc = state.acceptances[key];
    if (!acc)
        return { ok: false, error: "该委托当前没有接单人" };
    const task = state.tasks[key];
    if (task && task.publisherId !== publisherId) {
        return { ok: false, error: "只有发布人可以取消接单人的接单" };
    }
    if (acc.acceptorId === publisherId) {
        return { ok: false, error: "不能取消自己的接单" };
    }
    const acceptances = Object.assign({}, state.acceptances);
    delete acceptances[key];
    writeState(Object.assign(Object.assign({}, state), { acceptances: acceptances }));
    pushNotification({
        kind: "ACCEPTANCE_RELEASED",
        userId: acc.acceptorId,
        taskId: taskId,
        title: nameOf(profiles, publisherId) + " 取消了你的接单",
        body: codeOf(taskId) +
            " · " +
            (task ? task.title : "") +
            " —— 这一单已重新放回待接单状态，你不再是接单人。",
        actorId: publisherId,
    });
    return { ok: true, released: acc };
}
/** 接单人主动退出 */
function withdrawAcceptance(taskId, acceptorId, profiles) {
    const state = readState();
    const key = String(taskId);
    const acc = state.acceptances[key];
    if (!acc)
        return { ok: false, error: "该委托当前没有接单记录" };
    if (acc.acceptorId !== acceptorId) {
        return { ok: false, error: "只有接单人本人可以退出接单" };
    }
    if (acc.endType)
        return { ok: false, error: "这一单已经结束，无法退出" };
    const task = state.tasks[key];
    const next = Object.assign(Object.assign({}, acc), { endedAt: nowStamp(), endType: "AGENT_WITHDRAW", endReason: "接单人主动退出接单" });
    const creditDeltas = Object.assign({}, state.creditDeltas);
    creditDeltas[acceptorId] = (creditDeltas[acceptorId] || 0) - 5;
    writeState(Object.assign(Object.assign({}, state), { acceptances: Object.assign(Object.assign({}, state.acceptances), { [key]: next }), creditDeltas: creditDeltas }));
    const score = CREDIT_BASE_SCORE + (creditDeltas[acceptorId] || 0);
    pushNotification({
        kind: "CREDIT_CHANGED",
        userId: acceptorId,
        taskId: taskId,
        title: "信誉分 -5",
        body: codeOf(taskId) + " · 主动退出接单，信誉分变为 " + score + " 分。",
        delta: -5,
        score: score,
        actorId: acceptorId,
    });
    if (task && task.publisherId && task.publisherId !== acceptorId) {
        pushNotification({
            kind: "ACCEPTANCE_RELEASED",
            userId: task.publisherId,
            taskId: taskId,
            title: nameOf(profiles, acceptorId) + " 退出了接单",
            body: codeOf(taskId) + " · " + task.title + " —— 这一单已重新放回待接单状态。",
            actorId: acceptorId,
        });
    }
    return { ok: true, acceptance: next };
}
/** 发布人取消委托 */
function cancelTask(taskId, publisherId, profiles) {
    const state = readState();
    const key = String(taskId);
    const task = state.tasks[key];
    if (!task)
        return { ok: false, error: "委托不存在" };
    if (task.publisherId !== publisherId) {
        return { ok: false, error: "只有发布人可以取消委托" };
    }
    const acc = state.acceptances[key];
    const creditDeltas = Object.assign({}, state.creditDeltas);
    creditDeltas[publisherId] = (creditDeltas[publisherId] || 0) - 5;
    let acceptances = state.acceptances;
    if (acc && !acc.endType) {
        acceptances = Object.assign(Object.assign({}, state.acceptances), { [key]: Object.assign(Object.assign({}, acc), { endedAt: nowStamp(), endType: "PUBLISHER_CANCEL", endReason: "发布人在接单后取消委托" }) });
    }
    writeState(Object.assign(Object.assign({}, state), { acceptances: acceptances, creditDeltas: creditDeltas }));
    const score = CREDIT_BASE_SCORE + (creditDeltas[publisherId] || 0);
    pushNotification({
        kind: "CREDIT_CHANGED",
        userId: publisherId,
        taskId: taskId,
        title: "信誉分 -5",
        body: codeOf(taskId) + " · 接单后取消委托，信誉分变为 " + score + " 分。",
        delta: -5,
        score: score,
        actorId: publisherId,
    });
    if (acc && acc.acceptorId !== publisherId) {
        pushNotification({
            kind: "TASK_CANCELLED",
            userId: acc.acceptorId,
            taskId: taskId,
            title: nameOf(profiles, publisherId) + " 取消了委托",
            body: codeOf(taskId) + " · " + task.title + " —— 发布人取消了这一单，你的接单已结束。",
            actorId: publisherId,
        });
    }
    return { ok: true, acceptance: acc };
}
/* ============================================================
   凭证与确认
   ============================================================ */
/** 上传交接凭证（photo 为上传后的 URL，不是 data URL） */
function uploadEvidence(taskId, stage, photo, profiles) {
    const state = readState();
    const key = String(taskId);
    const acc = state.acceptances[key];
    if (!acc)
        return { ok: false, error: "尚未接单，无法上传凭证" };
    const next = Object.assign(Object.assign({}, acc), { evidence: acc.evidence.concat([
            {
                stage: stage,
                path: (photo && photo.url) ||
                    "uploads/evidence_" + taskId + "_" + stage.toLowerCase() + ".svg",
                caption: stage === "PICKUP"
                    ? photo && photo.name
                        ? "取物凭证 · " + photo.name
                        : "取物凭证"
                    : photo && photo.name
                        ? "送达凭证 · " + photo.name
                        : "送达凭证",
            },
        ]), pickedUpAt: stage === "PICKUP" && !acc.pickedUpAt ? nowStamp() : acc.pickedUpAt });
    writeState(Object.assign(Object.assign({}, state), { acceptances: Object.assign(Object.assign({}, state.acceptances), { [key]: next }) }));
    const task = state.tasks[key];
    if (task && task.publisherId && task.publisherId !== acc.acceptorId) {
        pushNotification({
            kind: "EVIDENCE_UPLOADED",
            userId: task.publisherId,
            taskId: taskId,
            title: stage === "PICKUP"
                ? nameOf(profiles, acc.acceptorId) + " 已取物"
                : nameOf(profiles, acc.acceptorId) + " 已送达",
            body: stage === "PICKUP"
                ? codeOf(taskId) + " · " + task.title + " —— 接单人已取到物品并上传凭证。"
                : codeOf(taskId) +
                    " · " +
                    task.title +
                    " —— 接单人已送达并上传凭证，等待你确认收到。",
            actorId: acc.acceptorId,
        });
    }
    return { ok: true, acceptance: next };
}
/** 确认交付（by = acceptor | publisher） */
function confirmDelivery(taskId, by, profiles) {
    const state = readState();
    const key = String(taskId);
    const acc = state.acceptances[key];
    if (!acc)
        return { ok: false, error: "尚未接单，无法确认" };
    const next = Object.assign({}, acc);
    if (by === "acceptor")
        next.acceptorConfirmedAt = nowStamp();
    else
        next.publisherConfirmedAt = nowStamp();
    if (next.acceptorConfirmedAt && next.publisherConfirmedAt) {
        next.endedAt = next.publisherConfirmedAt || next.acceptorConfirmedAt;
        next.endType = "COMPLETED";
        next.endReason = "双方确认完成";
    }
    const earnings = Object.assign({}, state.earnings);
    const creditDeltas = Object.assign({}, state.creditDeltas);
    let creditDelta = 0;
    if (next.endType === "COMPLETED" && !acc.endedAt) {
        const task = state.tasks[key];
        const topUp = state.topUps[key];
        const amount = (task ? task.reward : 0) + (topUp ? topUp.total : 0);
        earnings[next.acceptorId] = (earnings[next.acceptorId] || 0) + amount;
        creditDeltas[next.acceptorId] = (creditDeltas[next.acceptorId] || 0) + 2;
        creditDelta = 2;
    }
    writeState(Object.assign(Object.assign({}, state), { acceptances: Object.assign(Object.assign({}, state.acceptances), { [key]: next }), earnings: earnings, creditDeltas: creditDeltas }));
    const task = state.tasks[key];
    const peerId = by === "acceptor" ? (task ? task.publisherId : "") : acc.acceptorId;
    if (peerId) {
        pushNotification({
            kind: "ORDER_EVENT",
            userId: peerId,
            taskId: taskId,
            title: by === "acceptor"
                ? nameOf(profiles, acc.acceptorId) + " 已确认送达"
                : nameOf(profiles, task ? task.publisherId : "") + " 已确认收到",
            body: by === "acceptor"
                ? codeOf(taskId) + " · 等待你确认收款。"
                : codeOf(taskId) + " · 这一单已完成，报酬与信誉分已更新。",
            actorId: by === "acceptor" ? acc.acceptorId : task ? task.publisherId : "",
        });
    }
    if (next.acceptorConfirmedAt && next.publisherConfirmedAt) {
        const title = "订单已完成";
        if (task) {
            pushNotification({
                kind: "TASK_COMPLETED",
                userId: task.publisherId,
                taskId: taskId,
                title: title,
                body: codeOf(taskId) + " · " + task.title + " —— 双方已确认交接完成。",
                actorId: task.publisherId,
            });
        }
        pushNotification({
            kind: "TASK_COMPLETED",
            userId: acc.acceptorId,
            taskId: taskId,
            title: title,
            body: codeOf(taskId) +
                " · " +
                (task ? task.title : "") +
                " —— 双方已确认交接完成，报酬请与对方线下结算。",
            actorId: task ? task.publisherId : "",
        });
    }
    if (creditDelta !== 0) {
        const score = CREDIT_BASE_SCORE + (creditDeltas[acc.acceptorId] || 0);
        pushNotification({
            kind: "CREDIT_CHANGED",
            userId: acc.acceptorId,
            taskId: taskId,
            title: "信誉分 +" + creditDelta,
            body: codeOf(taskId) + " · 委托完成，信誉分变为 " + score + " 分。",
            delta: creditDelta,
            score: score,
            actorId: task ? task.publisherId : "",
        });
        noteCreditScore(acc.acceptorId, score);
    }
    return { ok: true, acceptance: next };
}
module.exports = {
    emptyState,
    readState,
    writeState,
    nextId,
    codeOf,
    nameOf,
    createTask,
    listTasks,
    getTask,
    acceptanceOf,
    acceptTask,
    releaseAcceptor,
    withdrawAcceptance,
    cancelTask,
    uploadEvidence,
    confirmDelivery,
};
