/**
 * 展示层辅助 —— 状态判定与文案
 * ------------------------------------------------------------
 * 与 Web 端 src/lib/campus.ts 的 orderStateOf / ORDER_STATE_* 完全一致。
 */
const { LOCATIONS } = require("./map-locations");
const { ZONE_DATA } = require("./map-zones");
/** 订单展示状态 */
const ORDER_STATE_LABEL = {
    COMPLETED: "已完成",
    IN_PROGRESS: "进行中",
    UNACCEPTED: "未接单",
    TIMEOUT_UNACCEPTED: "超时未接单",
    TIMEOUT_INCOMPLETE: "超时未完成",
    CANCELED: "已取消",
};
/**
 * 计算订单的展示状态。
 *
 * 规则（与 Web 端一致）：
 *   · 双方都确认 → 已完成
 *   · 发布人取消 / 管理员终止 → 已取消
 *   · 系统判定超时结束 → 超时未完成
 *   · 委托本身 status 是权威结论
 *   · 已过截止时间且没人接 → 超时未接单
 */
function orderStateOf(task, acceptance) {
    const now = Date.now();
    /* 现场操作产生的终态（优先） */
    if (acceptance) {
        if (acceptance.endType === "COMPLETED")
            return "COMPLETED";
        if (acceptance.endType === "PUBLISHER_CANCEL" ||
            acceptance.endType === "ADMIN_TERMINATE") {
            return "CANCELED";
        }
        if (acceptance.endType === "TIMEOUT")
            return "TIMEOUT_INCOMPLETE";
    }
    /* 委托本身的 status 是权威结论 */
    if (task.status === "COMPLETED")
        return "COMPLETED";
    if (task.status === "CANCELED")
        return "CANCELED";
    if (task.status === "EXPIRED")
        return "TIMEOUT_UNACCEPTED";
    /* 接单人主动退出 → 这一单回到未接单 */
    if (acceptance && acceptance.endType === "AGENT_WITHDRAW")
        return "UNACCEPTED";
    /* 有人接单 → 进行中 */
    if (acceptance && !acceptance.endType)
        return "IN_PROGRESS";
    /* 没人接单 */
    if (task.deadline) {
        const dl = new Date(task.deadline.replace(" ", "T")).getTime();
        if (dl && dl <= now)
            return "TIMEOUT_UNACCEPTED";
    }
    return "UNACCEPTED";
}
/** 状态 → 标签色 */
function stateTone(state) {
    switch (state) {
        case "COMPLETED":
            return "m-tag-green";
        case "IN_PROGRESS":
            return "m-tag-orange";
        case "TIMEOUT_UNACCEPTED":
        case "TIMEOUT_INCOMPLETE":
            return "m-tag-red";
        case "CANCELED":
            return "m-tag-gray";
        default:
            return "m-tag-red";
    }
}
/** 状态 → 筛选分组 */
function stateFilter(state) {
    if (state === "TIMEOUT_UNACCEPTED" || state === "TIMEOUT_INCOMPLETE")
        return "TIMEOUT";
    return state;
}
/** 地点名 */
function locName(id) {
    const l = LOCATIONS.find((x) => x.id === id);
    return l ? l.name : "";
}
/** 地点 → 所属片区 */
function zoneOf(locationId) {
    const loc = LOCATIONS.find((l) => l.id === locationId);
    if (!loc)
        return "";
    let best = "";
    let bestDist = Infinity;
    ZONE_DATA.forEach((z) => {
        const dx = (loc.lon - z.lon) * Math.cos((z.lat * Math.PI) / 180);
        const dy = loc.lat - z.lat;
        const d = dx * dx + dy * dy;
        if (d < bestDist) {
            bestDist = d;
            best = z.key;
        }
    });
    return best;
}
/** 片区名 */
function zoneName(key) {
    const z = ZONE_DATA.find((x) => x.key === key);
    return z ? z.name : "";
}
/**
 * 给委托补上展示用字段。
 * @param task 委托
 * @param acceptance 接单记录（可空）
 */
function decorateTask(task, acceptance) {
    const state = orderStateOf(task, acceptance);
    return Object.assign(Object.assign({}, task), { state: state, stateLabel: ORDER_STATE_LABEL[state], stateTone: stateTone(state), filterKey: stateFilter(state), pickupName: locName(task.pickupId), deliveryName: locName(task.deliveryId), zone: zoneOf(task.pickupId), acceptorId: acceptance ? acceptance.acceptorId : "", acceptedAt: acceptance ? acceptance.acceptedAt : "", evidenceCount: acceptance ? acceptance.evidence.length : 0 });
}
module.exports = {
    ORDER_STATE_LABEL,
    orderStateOf,
    stateTone,
    stateFilter,
    locName,
    zoneOf,
    zoneName,
    decorateTask,
};
