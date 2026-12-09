/**
 * 我的收益 —— 与 Web 端 /mobile/mine/wallet 一致
 * ------------------------------------------------------------
 *   · 顶部收益卡（累计接单报酬 + 接单 / 成功完成 / 信誉分）
 *   · 收益规则
 *   · 发布与接单（发布委托 / 接单 / 成功完成 / 注册时间）
 */
const ops = require("../../utils/store-ops");
const users = require("../../utils/users");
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
        total: 0,
        acceptedCount: 0,
        completedCount: 0,
        score: CREDIT_BASE_SCORE,
        registeredAt: "—",
        kv: [],
    },
    onShow() {
        applyNav(this);
        const user = users.currentUser();
        if (!user) {
            this.setData({ loggedIn: false, total: 0, acceptedCount: 0, completedCount: 0, kv: [] });
            return;
        }
        const accepted = ops.acceptedOf(user.id);
        const completed = accepted.filter((a) => a.endType === "COMPLETED");
        const score = CREDIT_BASE_SCORE + ops.creditDeltaOf(user.id);
        const profile = users.profileOf(user.id);
        this.setData({
            loggedIn: true,
            total: ops.earningsOf(user.id),
            acceptedCount: accepted.length,
            completedCount: completed.length,
            score: score,
            registeredAt: (profile && profile.registeredAt) || "—",
            kv: [
                { k: "发布委托", v: ops.tasksOf(user.id).length + " 单" },
                { k: "接单", v: accepted.length + " 单" },
                { k: "成功完成", v: completed.length + " 单" },
                { k: "注册时间", v: (profile && profile.registeredAt) || "—" },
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
