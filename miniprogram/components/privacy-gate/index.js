/**
 * 隐私授权弹窗组件 —— 可复用
 * ------------------------------------------------------------
 * 官方要求：调用隐私接口前必须获得用户明示同意，
 * 且弹窗里要有 <button open-type="agreePrivacyAuthorization">。
 * 依据 framework/user-privacy/PrivacyAuthorize.md。
 *
 * 用法（页面 json）：
 *   "usingComponents": { "privacy-gate": "/components/privacy-gate/index" }
 * 页面 wxml：
 *   <privacy-gate show="{{showPrivacy}}" bind:agree="onPrivacyAgree" />
 */
Component({
    properties: {
        /** 是否显示弹窗 */
        show: { type: Boolean, value: false },
        /** 协议标题 */
        title: { type: String, value: "隐私保护指引" },
    },
    methods: {
        /** 用户点击「同意」—— open-type 触发的回调 */
        onAgreePrivacyAuthorization() {
            /* 用户已同意，之后所有隐私接口和组件都可以调用了 */
            this.triggerEvent("agree");
        },
        /** 用户点击「暂不使用」 */
        onReject() {
            this.triggerEvent("reject");
        },
        /** 打开平台配置的隐私协议原文 */
        onOpenPrivacyContract() {
            wx.openPrivacyContract({
                fail() {
                    /* 打不开时不打扰用户 */
                },
            });
        },
        /** 阻止遮罩层上的滑动穿透 */
        noop() { },
    },
});
