/**
 * 业务状态（二）—— 评价 / 报酬追加 / 联系方式 / 申诉 / 超时结算
 * ------------------------------------------------------------
 * 与 Web 端 src/lib/live-ops.ts 行为完全一致。
 * 规则：
 *   · 只有发布人可以评价，满意 +1 / 一般 0 / 不满意 −3
 *   · 报酬接单前可追加
 *   · 联系方式默认隐藏，双方同意后才互相可见
 *   · 超时未完成 → 接单人 −5
 */
const { readState, writeState, nextId, codeOf, nameOf } = require("./store");
const { pushNotification, noteCreditScore, nowStamp } = require("./notifications");
const { REVIEW_CREDIT_DELTA, CREDIT_BASE_SCORE } = require("./config");
/* ============================================================
   评价
   ============================================================ */
/** 提交评价（只有发布人可评） */
function submitReview(input, profiles) {
    const state = readState();
    const key = String(input.taskId);
    const task = state.tasks[key];
    if (!task)
        return { ok: false, error: "委托不存在" };
    if (task.publisherId !== input.reviewerId) {
        return { ok: false, error: "只有发布人可以评价接单人" };
    }
    if (state.reviews[key]) {
        return { ok: false, error: "这一单已经评价过了" };
    }
    const acc = state.acceptances[key];
    if (!acc)
        return { ok: false, error: "这一单还没有接单记录，无法评价" };
    if (acc.endType !== "COMPLETED") {
        return { ok: false, error: "只有成功完成的委托才能评价" };
    }
    if (acc.acceptorId === input.reviewerId) {
        return { ok: false, error: "不能评价自己的接单" };
    }
    const review = {
        id: -(Date.now() % 1000000),
        taskId: input.taskId,
        acceptanceId: acc.id,
        reviewerId: input.reviewerId,
        revieweeId: acc.acceptorId,
        rating: input.rating,
        content: (input.content || "").trim(),
        createdAt: nowStamp(),
    };
    const delta = REVIEW_CREDIT_DELTA[input.rating];
    const creditDeltas = Object.assign({}, state.creditDeltas);
    if (delta !== 0) {
        creditDeltas[acc.acceptorId] = (creditDeltas[acc.acceptorId] || 0) + delta;
    }
    writeState(Object.assign(Object.assign({}, state), { reviews: Object.assign(Object.assign({}, state.reviews), { [key]: review }), creditDeltas: creditDeltas }));
    const rtext = input.rating === "GOOD" ? "满意" : input.rating === "NEUTRAL" ? "一般" : "不满意";
    pushNotification({
        kind: "REVIEW_RECEIVED",
        userId: acc.acceptorId,
        taskId: input.taskId,
        title: "收到一条评价 · " + rtext,
        body: codeOf(input.taskId) +
            " · " +
            task.title +
            " —— " +
            nameOf(profiles, input.reviewerId) +
            " 给你的评价：" +
            (review.content || "（未填写文字）"),
        actorId: input.reviewerId,
    });
    if (delta !== 0) {
        const score = CREDIT_BASE_SCORE + (creditDeltas[acc.acceptorId] || 0);
        pushNotification({
            kind: "CREDIT_CHANGED",
            userId: acc.acceptorId,
            taskId: input.taskId,
            title: "信誉分 " + (delta > 0 ? "+" : "") + delta,
            body: codeOf(input.taskId) + " · 收到" + rtext + "评价，信誉分变为 " + score + " 分。",
            delta: delta,
            score: score,
            actorId: input.reviewerId,
        });
        noteCreditScore(acc.acceptorId, score);
    }
    return { ok: true, review: review, creditDelta: delta };
}
/** 某单的评价 */
function reviewOf(taskId) {
    const state = readState();
    return state.reviews[String(taskId)] || null;
}
/** 某人收到的评价 */
function reviewsOfStudent(studentId) {
    const state = readState();
    return Object.keys(state.reviews)
        .map((k) => state.reviews[k])
        .filter((r) => r.revieweeId === studentId)
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}
/* ============================================================
   报酬追加
   ============================================================ */
/** 追加报酬（接单前可加） */
function topUpReward(taskId, publisherId, amount) {
    const state = readState();
    const key = String(taskId);
    if (state.acceptances[key]) {
        return { ok: false, error: "该委托已被接单，报酬已锁定，无法追加" };
    }
    const prev = state.topUps[key];
    const topUp = {
        taskId: taskId,
        publisherId: publisherId,
        total: (prev ? prev.total : 0) + amount,
        history: (prev ? prev.history : []).concat([{ amount: amount, at: nowStamp() }]),
    };
    writeState(Object.assign(Object.assign({}, state), { topUps: Object.assign(Object.assign({}, state.topUps), { [key]: topUp }) }));
    return { ok: true, topUp: topUp };
}
/* ============================================================
   联系方式交换
   ============================================================ */
/** 申请获取对方联系方式 */
function requestContact(taskId, requesterId, targetId, message, profiles) {
    const state = readState();
    if (requesterId === targetId) {
        return { ok: false, error: "不能向自己申请联系方式" };
    }
    const dup = Object.keys(state.contactRequests)
        .map((k) => state.contactRequests[k])
        .find((r) => r.taskId === taskId &&
        r.requesterId === requesterId &&
        r.targetId === targetId &&
        r.status !== "REJECTED");
    if (dup)
        return { ok: true, request: dup };
    const { id, seq } = nextId(state);
    const request = {
        id: id,
        taskId: taskId,
        requesterId: requesterId,
        targetId: targetId,
        status: "PENDING",
        message: (message || "").trim(),
        createdAt: nowStamp(),
        resolvedAt: "",
    };
    writeState(Object.assign(Object.assign({}, state), { seq: seq, contactRequests: Object.assign(Object.assign({}, state.contactRequests), { [String(id)]: request }) }));
    pushNotification({
        kind: "CONTACT_REQUEST",
        userId: targetId,
        taskId: taskId,
        title: nameOf(profiles, requesterId) + " 申请获取你的联系方式",
        body: codeOf(taskId) +
            " · " +
            nameOf(profiles, requesterId) +
            " 想与你联系，请到该委托详情页同意或拒绝。",
        actorId: requesterId,
    });
    return { ok: true, request: request };
}
/** 同意 / 拒绝联系方式申请 */
function resolveContactRequest(requestId, status, byUserId, profiles) {
    const state = readState();
    const req = state.contactRequests[String(requestId)];
    if (!req)
        return { ok: false, error: "申请不存在" };
    if (req.targetId !== byUserId) {
        return { ok: false, error: "只有被申请人可以处理这条申请" };
    }
    if (req.status !== "PENDING") {
        return { ok: false, error: "该申请已经处理过了" };
    }
    const next = Object.assign(Object.assign({}, req), { status: status, resolvedAt: nowStamp() });
    writeState(Object.assign(Object.assign({}, state), { contactRequests: Object.assign(Object.assign({}, state.contactRequests), { [String(requestId)]: next }) }));
    pushNotification({
        kind: status === "APPROVED" ? "CONTACT_APPROVED" : "CONTACT_REJECTED",
        userId: req.requesterId,
        taskId: req.taskId,
        title: status === "APPROVED"
            ? nameOf(profiles, req.targetId) + " 同意交换联系方式"
            : nameOf(profiles, req.targetId) + " 拒绝了联系方式申请",
        body: status === "APPROVED"
            ? codeOf(req.taskId) + " · 现在可以看到对方的联系方式了。"
            : codeOf(req.taskId) +
                " · 对方暂不同意交换联系方式，你可以到订单页重新申请。",
        actorId: req.targetId,
    });
    return { ok: true, request: next };
}
/** 某单某方向的联系方式申请 */
function contactRequestOf(taskId, requesterId, targetId) {
    const state = readState();
    const keys = Object.keys(state.contactRequests);
    for (let i = 0; i < keys.length; i++) {
        const r = state.contactRequests[keys[i]];
        if (r.taskId === taskId &&
            r.requesterId === requesterId &&
            r.targetId === targetId) {
            return r;
        }
    }
    return null;
}
/** 某人收到的联系方式申请（待处理） */
function contactRequestsFor(userId) {
    const state = readState();
    return Object.keys(state.contactRequests)
        .map((k) => state.contactRequests[k])
        .filter((r) => r.targetId === userId && r.status === "PENDING")
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}
/* ============================================================
   申诉
   ============================================================ */
/** 提交申诉 */
function submitAppeal(input) {
    const state = readState();
    const { id, seq } = nextId(state);
    const appeal = {
        id: id,
        appellantId: input.appellantId,
        targetTransactionId: input.targetTransactionId === undefined ? null : input.targetTransactionId,
        targetCreditId: input.targetCreditId === undefined ? null : input.targetCreditId,
        taskId: input.taskId === undefined ? null : input.taskId,
        reason: (input.reason || "").trim() || "对处理结果提出异议",
        evidence: (input.evidence || "").trim(),
        createdAt: nowStamp(),
        status: "PENDING",
        reviewerId: "",
        resolution: "",
        reviewedAt: "",
    };
    writeState(Object.assign(Object.assign({}, state), { seq: seq, submittedAppeals: Object.assign(Object.assign({}, state.submittedAppeals), { [String(id)]: appeal }) }));
    return appeal;
}
/** 某人的申诉 */
function appealsOf(studentId) {
    const state = readState();
    return Object.keys(state.submittedAppeals)
        .map((k) => state.submittedAppeals[k])
        .filter((a) => a.appellantId === studentId)
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}
/* ============================================================
   申诉处理（管理员）
   ------------------------------------------------------------
   与 Web 端 live-ops.ts 的 decideAppeal / adjustCredit 行为一致：
     · 管理员可以写一句话回复申诉人（status = REPLIED）
     · 也可以直接判成立 / 不成立
     · 每条处理结论都记处理人、结论文字与处理时间
     · 信誉分调整会留痕，并给被调整的人推一条「信誉分变动」提醒
   ============================================================ */
/** 全部申诉（管理员看全部，普通用户只看自己的） */
function allAppeals() {
    const state = readState();
    return Object.keys(state.submittedAppeals)
        .map((k) => state.submittedAppeals[k])
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}
/**
 * 处理一条申诉。
 * @param appealId 申诉 id
 * @param status "REPLIED" | "APPROVED" | "REJECTED" | "PENDING_COMPENSATION"
 * @param resolution 处理结论（管理员写的一句话回复）
 * @param reviewerId 处理人（管理员主码）
 */
function decideAppeal(appealId, status, resolution, reviewerId, profiles) {
    const state = readState();
    const key = String(appealId);
    const appeal = state.submittedAppeals[key];
    if (!appeal)
        return { ok: false, error: "申诉不存在" };
    const decision = {
        appealId: appeal.id,
        status: status,
        resolution: (resolution || "").trim(),
        reviewerId: reviewerId || "",
        reviewedAt: nowStamp(),
    };
    /* 结论写回申诉本身，方便「我的申诉」里直接显示 */
    const nextAppeal = Object.assign({}, appeal, {
        status: status,
        resolution: decision.resolution,
        reviewerId: decision.reviewerId,
        reviewedAt: decision.reviewedAt,
    });
    writeState(Object.assign(Object.assign({}, state), {
        submittedAppeals: Object.assign(Object.assign({}, state.submittedAppeals), { [key]: nextAppeal }),
        appeals: Object.assign(Object.assign({}, state.appeals), { [key]: decision }),
    }));
    /* 通知申诉人：管理员已给出处理结论 */
    if (decision.resolution) {
        pushNotification({
            kind: "APPEAL_DECIDED",
            userId: appeal.appellantId,
            taskId: appeal.taskId,
            title: "申诉已有回复 · " + (status === "APPROVED" ? "申诉成立" : status === "REJECTED" ? "申诉不成立" : "管理员已回复"),
            body: decision.resolution,
            actorId: decision.reviewerId,
            actorName: nameOf(profiles, decision.reviewerId),
        });
    }
    return { ok: true, decision: decision };
}
/**
 * 管理员调整某人的信誉分（留痕 + 推提醒）。
 * 与 Web 端 adjustCredit 一致：单次幅度不超过 100，必须写理由。
 */
function adjustCredit(studentId, delta, reason, operatorId, profiles) {
    const state = readState();
    const amount = Math.round(Number(delta));
    if (!studentId)
        return { ok: false, error: "请选择用户" };
    if (!isFinite(amount) || amount === 0)
        return { ok: false, error: "调整数值不能为 0" };
    if (Math.abs(amount) > 100)
        return { ok: false, error: "单次调整幅度不能超过 100 分" };
    if (!(reason || "").trim())
        return { ok: false, error: "请填写调整理由" };
    const adjustment = {
        id: -(Date.now() % 1000000),
        studentId: studentId,
        delta: amount,
        reason: (reason || "").trim(),
        operatorId: operatorId || "",
        createdAt: nowStamp(),
    };
    const creditAdjustments = Object.assign(Object.assign({}, state.creditAdjustments), { [String(adjustment.id)]: adjustment });
    /* 调整只记增量，分数 = 基准 + 增量 */
    const creditDeltas = Object.assign({}, state.creditDeltas);
    creditDeltas[studentId] = (creditDeltas[studentId] || 0) + amount;
    /* 调整记录与分值增量一次性写入，避免中途失败留下半截数据 */
    writeState(Object.assign(Object.assign({}, state), {
        creditAdjustments: creditAdjustments,
        creditDeltas: creditDeltas,
    }));
    const score = CREDIT_BASE_SCORE + (creditDeltas[studentId] || 0);
    pushNotification({
        kind: "CREDIT_CHANGED",
        userId: studentId,
        taskId: null,
        title: "信誉分 " + (amount > 0 ? "+" : "") + amount,
        body: "管理员调整了你的信誉分，当前 " + score + " 分。理由：" + adjustment.reason,
        delta: amount,
        score: score,
        actorId: adjustment.operatorId,
        actorName: nameOf(profiles, adjustment.operatorId),
    });
    noteCreditScore(studentId, score);
    return { ok: true, adjustment: adjustment, score: score };
}
/** 某人的信誉分调整记录 */
function creditAdjustmentsOf(studentId) {
    const state = readState();
    return Object.keys(state.creditAdjustments)
        .map((k) => state.creditAdjustments[k])
        .filter((a) => a.studentId === studentId)
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}
/* ============================================================
   超时结算
   ============================================================ */
/** 已过截止时间的单自动结束 */
function processTimeouts(state) {
    const now = Date.now();
    const acceptances = Object.assign({}, state.acceptances);
    const creditDeltas = Object.assign({}, state.creditDeltas);
    const timeouts = Object.assign({}, state.timeouts);
    let changed = false;
    const penalties = [];
    const notices = [];
    Object.keys(acceptances).forEach((key) => {
        const acc = acceptances[key];
        if (acc.endType)
            return;
        const task = state.tasks[key];
        if (!task || !task.deadline)
            return;
        const deadline = new Date(task.deadline.replace(" ", "T")).getTime();
        if (!deadline || deadline > now)
            return;
        /* 已确认取物的单：过截止时间仍可继续送达 / 确认收货，不自动结束 */
        if (acc.pickedUpAt)
            return;
        if (acc.acceptorConfirmedAt && acc.publisherConfirmedAt) {
            acceptances[key] = Object.assign(Object.assign({}, acc), { endedAt: acc.publisherConfirmedAt || acc.acceptorConfirmedAt, endType: "COMPLETED", endReason: "双方确认完成" });
            timeouts[key] = {
                taskId: acc.taskId,
                endType: "COMPLETED",
                reason: "双方确认完成",
                at: nowStamp(),
            };
            changed = true;
            return;
        }
        acceptances[key] = Object.assign(Object.assign({}, acc), { endedAt: nowStamp(), endType: "TIMEOUT", endReason: "超过截止时间未完成，系统自动判定超时" });
        timeouts[key] = {
            taskId: acc.taskId,
            endType: "TIMEOUT",
            reason: "超过截止时间未完成，系统自动判定超时",
            at: nowStamp(),
        };
        creditDeltas[acc.acceptorId] = (creditDeltas[acc.acceptorId] || 0) - 5;
        penalties.push({ studentId: acc.acceptorId, taskId: acc.taskId });
        notices.push({
            userId: acc.acceptorId,
            taskId: acc.taskId,
            title: "订单超时未完成",
            body: codeOf(acc.taskId) +
                " · " +
                task.title +
                " —— 超过截止时间未完成，这一单已自动结束。",
        });
        if (task.publisherId && task.publisherId !== acc.acceptorId) {
            notices.push({
                userId: task.publisherId,
                taskId: acc.taskId,
                title: "接单已超时结束",
                body: codeOf(acc.taskId) +
                    " · " +
                    task.title +
                    " —— 接单人超过截止时间未完成，这一单已自动结束。",
            });
        }
        changed = true;
    });
    if (!changed)
        return state;
    const next = Object.assign(Object.assign({}, state), { acceptances: acceptances, creditDeltas: creditDeltas, timeouts: timeouts });
    /* 通知推迟到下一个事件循环，避免在读取（渲染）期写 storage */
    if (notices.length) {
        const list = notices.slice();
        setTimeout(() => {
            list.forEach((nt) => {
                pushNotification({
                    kind: "TASK_TIMEOUT",
                    userId: nt.userId,
                    taskId: nt.taskId,
                    title: nt.title,
                    body: nt.body,
                });
            });
        }, 0);
    }
    if (penalties.length) {
        const list = penalties.slice();
        setTimeout(() => {
            list.forEach((p) => {
                const score = CREDIT_BASE_SCORE + (next.creditDeltas[p.studentId] || 0);
                pushNotification({
                    kind: "CREDIT_CHANGED",
                    userId: p.studentId,
                    taskId: p.taskId,
                    title: "信誉分 -5",
                    body: codeOf(p.taskId) + " · 超过截止时间未完成，信誉分变为 " + score + " 分。",
                    delta: -5,
                    score: score,
                });
                noteCreditScore(p.studentId, score);
            });
        }, 0);
    }
    return next;
}
/** 截止临近提醒（同一单只提醒一次） */
function checkDeadlineWarnings(state) {
    const now = Date.now();
    const WARN_MS = 30 * 60 * 1000;
    const warned = Object.assign({}, state.deadlineWarned);
    const notices = [];
    let changed = false;
    Object.keys(state.acceptances).forEach((key) => {
        const acc = state.acceptances[key];
        if (acc.endType)
            return;
        if (warned[key])
            return;
        const task = state.tasks[key];
        if (!task || !task.deadline)
            return;
        const left = new Date(task.deadline.replace(" ", "T")).getTime() - now;
        if (left <= 0)
            return;
        if (left > WARN_MS)
            return;
        warned[key] = nowStamp();
        changed = true;
        const mins = Math.max(1, Math.round(left / 60000));
        const when = "距截止时间还有约 " + mins + " 分钟";
        if (acc.acceptorId) {
            notices.push({
                userId: acc.acceptorId,
                taskId: acc.taskId,
                title: "订单即将超时",
                body: codeOf(acc.taskId) +
                    " · " +
                    task.title +
                    " —— " +
                    when +
                    "，请尽快完成并上传凭证。",
            });
        }
        if (task.publisherId && task.publisherId !== acc.acceptorId) {
            notices.push({
                userId: task.publisherId,
                taskId: acc.taskId,
                title: "接单即将超时",
                body: codeOf(acc.taskId) +
                    " · " +
                    task.title +
                    " —— " +
                    when +
                    "，接单人尚未完成交付。",
            });
        }
    });
    if (!changed)
        return state;
    const next = Object.assign(Object.assign({}, state), { deadlineWarned: warned });
    if (notices.length) {
        const list = notices.slice();
        setTimeout(() => {
            list.forEach((nt) => {
                pushNotification({
                    kind: "DEADLINE_NEAR",
                    userId: nt.userId,
                    taskId: nt.taskId,
                    title: nt.title,
                    body: nt.body,
                });
            });
        }, 0);
    }
    return next;
}
/* ============================================================
   查询辅助
   ============================================================ */
/** 某人的累计接单报酬 */
function earningsOf(studentId) {
    const state = readState();
    return state.earnings[studentId] || 0;
}
/** 某人的信誉分增量 */
function creditDeltaOf(studentId) {
    const state = readState();
    return state.creditDeltas[studentId] || 0;
}
/** 某人发布的委托 */
function tasksOf(studentId) {
    const state = readState();
    return Object.keys(state.tasks)
        .map((k) => state.tasks[k])
        .filter((t) => t.publisherId === studentId)
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}
/** 某人接的单 */
function acceptedOf(studentId) {
    const state = readState();
    return Object.keys(state.acceptances)
        .map((k) => state.acceptances[k])
        .filter((a) => a.acceptorId === studentId)
        .sort((a, b) => (a.acceptedAt < b.acceptedAt ? 1 : -1));
}
/** 读一次状态（供页面 onShow 刷新），顺便结算超时与临近提醒 */
function refresh() {
    const base = readState();
    const timedOut = processTimeouts(base);
    const warned = checkDeadlineWarnings(timedOut);
    if (timedOut !== base) {
        writeState(warned);
    }
    else if (warned !== timedOut) {
        writeState(warned);
    }
    return readState();
}
module.exports = {
    submitReview,
    reviewOf,
    reviewsOfStudent,
    topUpReward,
    requestContact,
    resolveContactRequest,
    contactRequestOf,
    contactRequestsFor,
    submitAppeal,
    appealsOf,
    allAppeals,
    decideAppeal,
    adjustCredit,
    creditAdjustmentsOf,
    processTimeouts,
    checkDeadlineWarnings,
    earningsOf,
    creditDeltaOf,
    tasksOf,
    acceptedOf,
    refresh,
};
