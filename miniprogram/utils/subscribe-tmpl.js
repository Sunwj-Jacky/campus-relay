/**
 * 订阅消息模板 ID —— 需要在 MP 后台配置后替换
 * ------------------------------------------------------------
 * 配置路径：微信公众平台 → 功能 → 订阅消息 → 公共模板库
 *
 * ⚠️ 下面全部是占位值，接入后必须替换为真实模板 id，
 *    否则 wx.requestSubscribeMessage 会返回 20001（模板不存在）。
 */
const TMPL_IDS = {
    /** ① 订单进度通知 */
    ORDER: "REPLACE_ORDER_TMPL_ID",
    /** ② 截止与超时提醒 */
    TIMEOUT: "REPLACE_TIMEOUT_TMPL_ID",
    /** ③ 信誉分变动通知 */
    CREDIT: "REPLACE_CREDIT_TMPL_ID",
    /** ④ 收到评价通知 */
    REVIEW: "REPLACE_REVIEW_TMPL_ID",
    /** ⑤ 联系方式交换通知 */
    CONTACT: "REPLACE_CONTACT_TMPL_ID",
};
/** 是否已配置真实模板 id */
function configured() {
    const all = Object.keys(TMPL_IDS).map((k) => TMPL_IDS[k]);
    return all.every((id) => id.indexOf("REPLACE") === -1);
}
module.exports = {
    TMPL_IDS,
    configured,
};
