/**
 * 我的
 * ------------------------------------------------------------
 * 与 Web 端 /mobile/mine 保持一致：
 *   · 未登录 → 登录引导卡 + 功能入口（发布委托 / 接任务 / 联系客服）
 *   · 已登录 → 红头资料（头像 / 姓名 / 学号 / 退出）
 *              + 我的接力统计卡（4 项）+ 累计接单报酬
 *              + 快捷入口 4 宫格
 *              + 分组菜单（我的订单 / 信誉与收益 / 其他 / 管理）
 */
const users = require("../../utils/users");
const ops = require("../../utils/store-ops");
const notify = require("../../utils/notifications");
const ordersScope = require("../../utils/orders-scope");
const { CREDIT_BASE_SCORE } = require("../../utils/config");
const { applyNav, syncTabBar } = require("../../utils/page-mixin");
Page({
    data: {
        /* 导航栏尺寸 */
        nav: {},
        statusBarHeight: 20,
        navContentHeight: 44,
        navTotalHeight: 64,
        capsuleWidth: 87,
        capsuleRight: 7,
        loggedIn: false,
        user: null,
        userInitial: "",
        isAdmin: false,
        score: CREDIT_BASE_SCORE,
        earnings: 0,
        publishedCount: 0,
        acceptedCount: 0,
        completedCount: 0,
        reviewCount: 0,
        unread: 0,
    },
    onShow() {
        this.refresh();
        applyNav(this);
        /* 让底部 tabBar 的高亮与当前页保持一致 */
        syncTabBar(this);
    },
    refresh() {
        const user = users.currentUser();
        if (!user) {
            this.setData({
                loggedIn: false,
                user: null,
                unread: 0,
            });
            return;
        }
        const tasks = ops.tasksOf(user.id);
        const accepted = ops.acceptedOf(user.id);
        const reviews = ops.reviewsOfStudent(user.id);
        const delta = ops.creditDeltaOf(user.id);
        this.setData({
            loggedIn: true,
            user: user,
            userInitial: (user.name || "").slice(0, 1),
            isAdmin: users.isAdmin(user.id),
            score: CREDIT_BASE_SCORE + delta,
            earnings: ops.earningsOf(user.id),
            publishedCount: tasks.length,
            acceptedCount: accepted.length,
            completedCount: accepted.filter((a) => a.endType === "COMPLETED").length,
            reviewCount: reviews.length,
            unread: notify.unreadCount(user.id),
        });
    },
    /* ---------- 导航 ---------- */
    onGoLogin() {
        wx.navigateTo({ url: "/pages/login/login" });
    },
    onGoPublished() {
        ordersScope.requestScope("PUBLISHED");
        wx.switchTab({ url: "/pages/orders/orders" });
    },
    onGoAccepted() {
        ordersScope.requestScope("ACCEPTED");
        wx.switchTab({ url: "/pages/orders/orders" });
    },
    onGoWallet() {
        wx.navigateTo({ url: "/pages/wallet/wallet" });
    },
    onGoCredit() {
        wx.navigateTo({ url: "/pages/credit/credit" });
    },
    onGoMessages() {
        wx.navigateTo({ url: "/pages/messages/messages" });
    },
    onGoRules() {
        wx.navigateTo({ url: "/pages/rules/rules" });
    },
    onGoContact() {
        wx.navigateTo({ url: "/pages/contact/contact" });
    },
    onGoService() {
        wx.navigateTo({ url: "/pages/service/service" });
    },
    onGoProfile() {
        wx.navigateTo({ url: "/pages/profile/profile" });
    },
    onGoSettings() {
        wx.navigateTo({ url: "/pages/settings/settings" });
    },
    onGoAppeal() {
        wx.navigateTo({ url: "/pages/appeal/appeal" });
    },
    onGoPublish() {
        wx.navigateTo({ url: "/pages/publish/publish" });
    },
    onGoHall() {
        wx.switchTab({ url: "/pages/hall/hall" });
    },
    /* ---------- 退出登录 ---------- */
    onSignOut() {
        wx.showModal({
            title: "退出登录",
            content: "退出后本地保存的登录态会被清除，订单数据仍保留在本机。",
            confirmColor: "#ae112a",
            success: (r) => {
                if (!r.confirm)
                    return;
                users.signOut();
                wx.showToast({ title: "已退出", icon: "success" });
                this.refresh();
            },
        });
    },
});
