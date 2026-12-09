/**
 * 订单 Tab 的范围传递
 * ------------------------------------------------------------
 * 订单页是 tabBar 页面，wx.navigateTo 不能带参数跳转到它，
 * 所以「我的」页跳转过来时先在这里记一次范围，
 * 订单页 onLoad 时取走（只生效一次）。
 */
let pendingScope = null;
/** 请求订单页切到某个范围（PUBLISHED / ACCEPTED） */
function requestScope(scope) {
    pendingScope = scope === "ACCEPTED" ? "ACCEPTED" : "PUBLISHED";
}
/** 取走待生效的范围（取一次即失效） */
function takeScope() {
    const s = pendingScope;
    pendingScope = null;
    return s;
}
module.exports = { requestScope, takeScope };
