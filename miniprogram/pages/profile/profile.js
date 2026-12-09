/**
 * 个人资料 —— 与 Web 端 /mobile/mine/profile 一致
 * ------------------------------------------------------------
 * 账户资料：学号 / 用户名 / 注册时间 / 账户状态 / 信誉分
 */
const users = require("../../utils/users");
const ops = require("../../utils/store-ops");
const { CREDIT_BASE_SCORE } = require("../../utils/config");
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
        loggedIn: false,
        rows: [],
    },
    onShow() {
        applyNav(this);
        const user = users.currentUser();
        if (!user) {
            this.setData({ loggedIn: false, rows: [] });
            return;
        }
        const score = CREDIT_BASE_SCORE + ops.creditDeltaOf(user.id);
        const profile = users.profileOf(user.id);
        this.setData({
            loggedIn: true,
            rows: [
                { k: "学号", v: user.id },
                { k: "用户名", v: user.name },
                { k: "注册时间", v: (profile && profile.registeredAt) || "—" },
                { k: "账户状态", v: "ACTIVE" },
                { k: "信誉分", v: String(score) },
            ],
        });
    },
    onGoLogin() {
        wx.navigateTo({ url: "/pages/login/login" });
    },
    onBack() {
        const pages = getCurrentPages();
        if (pages.length > 1) {
            wx.navigateBack();
            return;
        }
        wx.switchTab({ url: "/pages/mine/mine" });
    },
});
