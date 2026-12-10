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
/** 解析时间戳（YYYY-MM-DD HH:mm:ss） */
function parseStamp(stamp) {
    if (!stamp)
        return 0;
    const t = new Date(String(stamp).replace(" ", "T")).getTime();
    return Number.isFinite(t) ? t : 0;
}
/** 委托是否已过截止时间 */
function isPastDeadline(task, now) {
    const dl = parseStamp(task && task.deadline);
    return !!(dl && dl <= (now || Date.now()));
}
/** 接单是否仍有效（存在、没有结束类型、且双方未都确认完成） */
function hasActiveAcceptance(acceptance) {
    return !!(acceptance &&
        !acceptance.endType &&
        !(acceptance.acceptorConfirmedAt && acceptance.publisherConfirmedAt));
}
/**
 * 计算订单的展示状态。
 *
 * 规则（与 Web 端一致）：
 *   · 委托本身 status 是权威结论
 *   · 有效接单记录 → 进行中
 *   · 已结束接单按 endType 映射
 *   · 已过截止时间且没人接 → 超时未接单
 *
 * 旁观者拿不到接单明细时，也要能根据 status = ACCEPTED / PICKED_UP /
 * CONFIRMING 或服务端的 acceptanceId / acceptorId 判断「已被接单」，
 * 不能把「没有接单明细」当成「无人接单」。
 */
function orderStateOf(task, acceptance) {
    const now = Date.now();
    /* 委托本身的 status 是权威结论 */
    if (task.status === "COMPLETED")
        return "COMPLETED";
    if (task.status === "CANCELED")
        return "CANCELED";
    if (task.status === "EXPIRED")
        return "TIMEOUT_UNACCEPTED";
    /* 现场接单记录的终态 */
    if (acceptance) {
        if (acceptance.endType === "COMPLETED")
            return "COMPLETED";
        if (acceptance.acceptorConfirmedAt && acceptance.publisherConfirmedAt)
            return "COMPLETED";
        if (acceptance.endType === "PUBLISHER_CANCEL" ||
            acceptance.endType === "ADMIN_TERMINATE") {
            return "CANCELED";
        }
        if (acceptance.endType === "TIMEOUT")
            return "TIMEOUT_INCOMPLETE";
        if (acceptance.endType === "AGENT_WITHDRAW") {
            /* 接单人主动退出 → 这一单回到待接单（若已过截止则算超时） */
            return isPastDeadline(task, now) ? "TIMEOUT_UNACCEPTED" : "UNACCEPTED";
        }
        if (!acceptance.endType)
            return "IN_PROGRESS";
    }
    /* 服务端状态：已经有人接单，只是列表里没有接单明细 */
    if (task.status === "PICKED_UP" || task.status === "CONFIRMING") {
        /* 已取物：过截止时间仍继续送达 */
        return "IN_PROGRESS";
    }
    if (task.status === "ACCEPTED") {
        /* 已接单但还没取物 → 过截止时间按超时未完成展示 */
        return isPastDeadline(task, now) ? "TIMEOUT_INCOMPLETE" : "IN_PROGRESS";
    }
    /* 有效接单编号（服务端字段）—— 同样视为已被接单 */
    if (task.acceptanceId || task.acceptorId) {
        return isPastDeadline(task, now) ? "TIMEOUT_INCOMPLETE" : "IN_PROGRESS";
    }
    /* 没人接单 */
    if (isPastDeadline(task, now))
        return "TIMEOUT_UNACCEPTED";
    return "UNACCEPTED";
}
/**
 * 是否允许接单。
 * 首页、大厅、详情共用同一规则：
 *   · 没有任何有效接单记录
 *   · 服务端状态为 OPEN（或本地还没有状态）
 *   · 没有 acceptanceId / acceptorId
 *   · 未过截止时间
 */
function canAcceptTask(task, acceptance) {
    if (hasActiveAcceptance(acceptance))
        return false;
    if (task.acceptanceId || task.acceptorId)
        return false;
    if (task.status && task.status !== "OPEN")
        return false;
    return !isPastDeadline(task);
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
/** 地点类型 */
function locType(id) {
    const l = LOCATIONS.find((x) => x.id === id);
    return l ? l.type : "";
}
/** 地点 → 所属片区 */
function zoneOf(locationId) {
    const loc = LOCATIONS.find((l) => l.id === locationId);
    if (!loc)
        return "";
    if (loc.zone)
        return loc.zone;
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
    const active = hasActiveAcceptance(acceptance);
    return Object.assign(Object.assign({}, task), {
        state: state,
        stateLabel: ORDER_STATE_LABEL[state],
        stateTone: stateTone(state),
        filterKey: stateFilter(state),
        pickupName: locName(task.pickupId),
        pickupType: locType(task.pickupId),
        deliveryName: locName(task.deliveryId),
        deliveryType: locType(task.deliveryId),
        zone: zoneOf(task.pickupId),
        acceptorId: active ? acceptance.acceptorId : "",
        acceptedAt: active ? acceptance.acceptedAt : "",
        evidenceCount: acceptance ? (acceptance.evidence || []).length : 0,
    });
}
module.exports = {
    ORDER_STATE_LABEL,
    orderStateOf,
    canAcceptTask,
    isPastDeadline,
    parseStamp,
    hasActiveAcceptance,
    stateTone,
    stateFilter,
    locName,
    locType,
    zoneOf,
    zoneName,
    decorateTask,
};
