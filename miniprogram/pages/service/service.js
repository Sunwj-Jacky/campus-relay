/**
 * 联系客服 —— 与 Web 端 /mobile/mine/contact 一致
 * ------------------------------------------------------------
 * 平台负责人 / 邮箱 / 反馈与咨询 / 说明四块，
 * 排版与网页手机版完全一致。
 */
const { applyNav } = require("../../utils/page-mixin");
Page({
    data: {
        /* 导航栏尺寸（状态栏 / 胶囊按钮） */
        nav: {},
        statusBarHeight: 20,
        navContentHeight: 44,
        navTotalHeight: 64,
        capsuleWidth: 87,
        capsuleRight: 7,
        email: "sunweijie2024201578@ruc.edu.cn",
    },
    onLoad() {
        applyNav(this);
    },
    onShow() {
        applyNav(this);
    },
    onCopyEmail() {
        wx.setClipboardData({
            data: this.data.email,
            success() {
                wx.showToast({ title: "邮箱已复制", icon: "success" });
            },
            fail() {
                wx.showToast({ title: "复制失败，请手动输入", icon: "none" });
            },
        });
    },
    onBack() {
        const pages = getCurrentPages();
        if (pages.length > 1) {
            wx.navigateBack();
            return;
        }
        wx.switchTab({ url: "/pages/mine/mine" });
    },
    onGoHome() {
        wx.switchTab({ url: "/pages/index/index" });
    },
});
