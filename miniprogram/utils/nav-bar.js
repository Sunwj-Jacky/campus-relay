/**
 * 导航栏尺寸计算
 * ------------------------------------------------------------
 * 小程序自定义导航栏（navigationStyle: "custom"）时，需要自己处理三件事：
 *   1. 状态栏（时间 / 电量 / 信号）的高度 —— 用 statusBarHeight 让位；
 *   2. 右上角胶囊按钮（··· 与 ⊙）的位置 —— 标题不能被它压住；
 *   3. 导航条自身高度 —— 与胶囊按钮等高，看起来才整齐。
 *
 * 关键结论：**系统不会自动避开**。navigationStyle 为 custom 时，
 * 微信把整块顶部区域都交给开发者绘制，若不主动留白，
 * 状态栏与胶囊按钮就会盖在页面内容上（标题被挤、按钮被压）。
 *
 * 这里统一封装一份尺寸，各页面共用，保证所有页面高度一致。
 */
/** 兜底尺寸：设计稿按 375 / 390 宽推导 */
var FALLBACK = {
    statusBarHeight: 20,
    navBarHeight: 44,
    navContentHeight: 44,
    capsuleWidth: 87,
    capsuleRight: 7,
    capsuleTop: 26,
};
/**
 * 取窗口信息。
 * 微信 2.20.1+ 用 wx.getWindowInfo()，老版本回退 wx.getSystemInfoSync()。
 */
function getWindowInfo() {
    try {
        if (typeof wx.getWindowInfo === "function") {
            return wx.getWindowInfo();
        }
    }
    catch (e) {
        /* ignore */
    }
    try {
        if (typeof wx.getSystemInfoSync === "function") {
            return wx.getSystemInfoSync();
        }
    }
    catch (e) {
        /* ignore */
    }
    return {};
}
/**
 * 取胶囊按钮（右上角 ··· ⊙）的矩形信息。
 * 拿不到时（例如开发者工具早期版本）返回 null。
 */
function getCapsuleRect() {
    try {
        if (typeof wx.getMenuButtonBoundingClientRect === "function") {
            return wx.getMenuButtonBoundingClientRect() || null;
        }
    }
    catch (e) {
        /* ignore */
    }
    return null;
}
/**
 * 计算导航栏所需的全部尺寸。
 * @returns {{
 *   statusBarHeight: number,
 *   navBarHeight: number,
 *   navContentHeight: number,
 *   navTotalHeight: number,
 *   capsuleWidth: number,
 *   capsuleRight: number,
 *   menuRight: number,
 *   windowWidth: number
 * }}
 */
function computeMetrics() {
    var win = getWindowInfo();
    var windowWidth = win.windowWidth || 375;
    var statusBarHeight = win.statusBarHeight;
    if (typeof statusBarHeight !== "number" || statusBarHeight <= 0) {
        statusBarHeight = FALLBACK.statusBarHeight;
    }
    var capsule = getCapsuleRect();
    var navBarHeight = FALLBACK.navBarHeight;
    var capsuleWidth = FALLBACK.capsuleWidth;
    var capsuleRight = FALLBACK.capsuleRight;
    var menuRight = 0;
    if (capsule && capsule.width && capsule.height) {
        /* 导航条高度 = 胶囊高度 + 上下各 4px，整体再向上对齐胶囊顶部 */
        navBarHeight = Math.round(capsule.height + 8);
        capsuleWidth = Math.round(capsule.width);
        capsuleRight = Math.round(windowWidth - capsule.right);
        menuRight = Math.round(windowWidth - capsule.left);
    }
    else {
        menuRight = windowWidth - capsuleRight - capsuleWidth;
    }
    /* 导航条内的内容高度（不含状态栏） */
    var navContentHeight = navBarHeight;
    return {
        statusBarHeight: statusBarHeight,
        navBarHeight: navBarHeight,
        navContentHeight: navContentHeight,
        navTotalHeight: statusBarHeight + navBarHeight,
        capsuleWidth: capsuleWidth,
        capsuleRight: capsuleRight,
        menuRight: menuRight,
        windowWidth: windowWidth,
    };
}
/**
 * 页面数据形式，便于直接 setData。
 */
function metrics() {
    var m = computeMetrics();
    return {
        statusBarHeight: m.statusBarHeight,
        navBarHeight: m.navBarHeight,
        navContentHeight: m.navContentHeight,
        navTotalHeight: m.navTotalHeight,
        capsuleWidth: m.capsuleWidth,
        capsuleRight: m.capsuleRight,
        menuRight: m.menuRight,
    };
}
module.exports = {
    FALLBACK: FALLBACK,
    computeMetrics: computeMetrics,
    metrics: metrics,
};
