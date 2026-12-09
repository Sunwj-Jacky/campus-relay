/**
 * 隐私授权 —— 页面侧调用入口
 * ------------------------------------------------------------
 * 依据 framework/user-privacy/PrivacyAuthorize.md：
 *   隐私接口必须在用户触发相关功能时调用，
 *   并且要先判断是否需要弹隐私协议。
 *
 * 两种接入方式，本模块同时支持：
 *   1. 主动判断：wx.getPrivacySetting → 需要时弹自定义弹窗
 *   2. 被动监听：wx.onNeedPrivacyAuthorization（平台侧触发）
 *      —— 由 app.js 统一注册一次，弹窗由当前页面承载
 *
 * 页面用法：
 *   1. data 里放 showPrivacy: false
 *   2. wxml 里放 <privacy-gate show="{{showPrivacy}}" bind:agree="onPrivacyAgree" />
 *      并在 usingComponents 中注册 "privacy-gate": "/components/privacy-gate/index"
 *   3. 需要隐私接口时调用 ensurePrivacyAuth(() => { ...真正逻辑... })
 */
/** 当前页面挂起的待执行动作 */
const PENDING_KEY = "__privacyPending";
/** 全局监听器是否已注册（由 app.js 调用） */
let listenerInstalled = false;
/**
 * 注册 wx.onNeedPrivacyAuthorization 全局监听。
 * 由 app.js 在 onLaunch 中调用一次即可。
 */
function installGlobalListener() {
    if (listenerInstalled)
        return;
    listenerInstalled = true;
    if (typeof wx.onNeedPrivacyAuthorization !== "function")
        return;
    wx.onNeedPrivacyAuthorization((resolve, eventInfo) => {
        const pages = getCurrentPages();
        const page = pages[pages.length - 1];
        if (!page) {
            /* 没有页面承载弹窗，直接拒绝，避免平台一直等待 */
            resolve({ event: "disagree" });
            return;
        }
        /* 记录本次 resolve，供页面同意后回传 */
        page.__privacyResolve = resolve;
        page.__privacyReferrer = (eventInfo && eventInfo.referrer) || "";
        page.setData({ showPrivacy: true });
    });
}
/**
 * 确保已获得隐私授权，然后执行 fn。
 * 若需要弹窗，通过 page.setData({ showPrivacy: true }) 显示
 * 页面内的 privacy-gate 组件，用户同意后由组件 bind:agree 回调继续。
 */
function ensurePrivacyAuth(fn) {
    const pages = getCurrentPages();
    const page = pages[pages.length - 1];
    if (!page) {
        if (fn)
            fn();
        return;
    }
    wx.getPrivacySetting({
        success(res) {
            if (!res.needAuthorization) {
                if (fn)
                    fn();
                return;
            }
            page[PENDING_KEY] = fn || null;
            page.setData({ showPrivacy: true });
        },
        fail() {
            page[PENDING_KEY] = fn || null;
            page.setData({ showPrivacy: true });
        },
    });
}
/**
 * 页面里绑定到 privacy-gate 的 agree 事件上。
 * 用户同意后继续执行之前挂起的动作。
 */
function onPrivacyAgreed(page) {
    const pages = getCurrentPages();
    const p = page || pages[pages.length - 1];
    if (!p)
        return;
    const pending = p[PENDING_KEY];
    p[PENDING_KEY] = null;
    p.setData({ showPrivacy: false });
    /* 若由 onNeedPrivacyAuthorization 触发，需要回传 resolve 给平台 */
    if (typeof p.__privacyResolve === "function") {
        const resolve = p.__privacyResolve;
        p.__privacyResolve = null;
        resolve({ buttonId: "agree-btn", event: "agree" });
    }
    if (pending)
        pending();
}
/**
 * 用户拒绝时的处理。
 */
function onPrivacyRejected(page) {
    const pages = getCurrentPages();
    const p = page || pages[pages.length - 1];
    if (!p)
        return;
    p[PENDING_KEY] = null;
    p.setData({ showPrivacy: false });
    if (typeof p.__privacyResolve === "function") {
        const resolve = p.__privacyResolve;
        p.__privacyResolve = null;
        resolve({ event: "disagree" });
    }
}
module.exports = {
    ensurePrivacyAuth,
    onPrivacyAgreed,
    onPrivacyRejected,
    installGlobalListener,
};
