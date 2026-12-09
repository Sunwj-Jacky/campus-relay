/**
 * 隐私授权 —— 官方合规要求
 * ------------------------------------------------------------
 * 依据：
 *   · api/open-api/privacy/wx.md
 *   · framework/user-privacy/miniprogram-intro.md
 *
 * 规则要点：
 *   1. 隐私接口（选图、定位等）必须在用户触发相关功能时才能调用，
 *      不能在启动时提前索取授权（最小必要原则）。
 *   2. 先用 wx.getPrivacySetting 判断是否需要弹窗；
 *      需要时由 <button open-type="agreePrivacyAuthorization"> 触发同意。
 *   3. 用户同意后才可调用隐私接口。
 *
 * 本模块采用官方 demo1 的写法（getPrivacySetting + agreePrivacyAuthorization）。
 */
const { ensurePrivacyAuth } = require("./privacy-gate");
/** 隐私接口清单 —— 与 MP 后台「用户隐私保护指引」中声明的保持一致 */
const PRIVACY_APIS = {
    /** 收集你选中的照片或视频信息 */
    chooseMedia: {
        api: "wx.chooseMedia",
        desc: "用于上传物品图片与交接凭证照片",
    },
};
/**
 * 弹隐私协议弹窗。
 * 页面需放置：
 *   <view wx:if="{{showPrivacy}}">
 *     <button id="agree-btn" open-type="agreePrivacyAuthorization"
 *       bindagreeprivacyauthorization="handleAgreePrivacyAuthorization">同意</button>
 *   </view>
 */
function showPrivacyDialog(setShow, onAgree) {
    wx.getPrivacySetting({
        success(res) {
            if (res.needAuthorization) {
                setShow(true);
            }
            else {
                if (onAgree)
                    onAgree();
            }
        },
        fail() {
            setShow(true);
        },
    });
}
/**
 * 在调用隐私接口前确保已获得授权。
 * 返回 Promise<boolean>：true 表示可以调用。
 */
function ensureAuthorized() {
    return new Promise((resolve) => {
        wx.getPrivacySetting({
            success(res) {
                resolve(!res.needAuthorization);
            },
            fail() {
                resolve(false);
            },
        });
    });
}
/** 便捷封装：确保授权后执行 fn */
function withPrivacy(fn) {
    ensurePrivacyAuth(fn);
}
module.exports = {
    PRIVACY_APIS,
    showPrivacyDialog,
    ensureAuthorized,
    withPrivacy,
};
