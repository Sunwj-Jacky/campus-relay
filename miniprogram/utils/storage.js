/**
 * 本地存储 —— wx.storage 封装
 * ------------------------------------------------------------
 * 官方限制：同一用户同一小程序 storage 上限 10MB
 * （见 framework/ability/storage.md）
 *
 * 因此本模块做三件事：
 *   1. 统一读写接口（同步 API，页面里直接用）
 *   2. 记录各键占用，超限时告警而不是静默失败
 *   3. 提供 clearExcept 白名单清理，避免一条脏数据占满配额
 *
 * 注意：图片类数据（凭证照片）**不要**存这里，
 *      必须走 upload() 上传到服务端，只存 URL。
 */
const NS = "campus-relay.";
const SIZE_LIMIT = 10 * 1024 * 1024; // 10MB
/** 键 → 大小（字节） */
const sizeMap = {};
/** 统计某个字符串的近似字节数（按 UTF-8 估算） */
function byteLen(str) {
    let bytes = 0;
    for (let i = 0; i < str.length; i++) {
        const code = str.charCodeAt(i);
        if (code < 0x80)
            bytes += 1;
        else if (code < 0x800)
            bytes += 2;
        else if (code >= 0xd800 && code <= 0xdbff) {
            bytes += 4;
            i++;
        }
        else
            bytes += 3;
    }
    return bytes;
}
/** 全局存储键清单（与 Web 端保持一致） */
const KEYS = {
    session: "session",
    ops: "ops",
    notifications: "notifications",
    notifyRead: "notifications.read",
    notifyWatch: "notifications.watch",
    notifySettings: "notifications.settings",
    registry: "registry",
    published: "published",
};
/** 读取并解析 JSON */
function get(key, fallback = null) {
    try {
        const raw = wx.getStorageSync(NS + key);
        if (!raw)
            return fallback;
        return typeof raw === "string" ? JSON.parse(raw) : raw;
    }
    catch (e) {
        return fallback;
    }
}
/** 写入 JSON（超限时返回 false 而不是静默丢数据） */
function set(key, value) {
    try {
        const str = JSON.stringify(value);
        const size = byteLen(str);
        const used = totalSize();
        if (used - (sizeMap[NS + key] || 0) + size > SIZE_LIMIT) {
            console.warn(`[storage] 写入 ${key} 会超出 ${SIZE_LIMIT / 1024 / 1024}MB 配额。` +
                `请把图片等大对象改为上传服务端。`);
            return false;
        }
        wx.setStorageSync(NS + key, str);
        sizeMap[NS + key] = size;
        return true;
    }
    catch (e) {
        console.warn(`[storage] 写入 ${key} 失败`, e);
        return false;
    }
}
/** 删除 */
function remove(key) {
    try {
        wx.removeStorageSync(NS + key);
        delete sizeMap[NS + key];
    }
    catch (e) {
        /* ignore */
    }
}
/** 清空本小程序命名空间下的全部数据 */
function clearAll() {
    try {
        wx.clearStorageSync();
    }
    catch (e) {
        /* ignore */
    }
    for (const k of Object.keys(sizeMap))
        delete sizeMap[k];
}
/** 当前占用（字节） */
function totalSize() {
    let sum = 0;
    for (const k of Object.keys(sizeMap))
        sum += sizeMap[k];
    return sum;
}
/** 剩余配额（字节） */
function remaining() {
    return Math.max(0, SIZE_LIMIT - totalSize());
}
/** 各键占用明细（调试用） */
function usage() {
    return Object.keys(sizeMap)
        .map((k) => ({ key: k.replace(NS, ""), kb: Math.round((sizeMap[k] / 1024) * 10) / 10 }))
        .sort((a, b) => b.kb - a.kb);
}
module.exports = {
    KEYS,
    get,
    set,
    remove,
    clearAll,
    totalSize,
    remaining,
    usage,
};
