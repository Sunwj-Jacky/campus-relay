/**
 * 设置 —— 与 Web 端 /mobile/settings 一致
 * ------------------------------------------------------------
 *   · 账户（登录 / 注册 / 退出登录）
 *   · 联系方式（小程序可自行维护，Web 端在注册时填写）
 *   · 帮助与规则（计分标准 / 隐私保护指引 / 提交申诉 / 联系客服）
 *   · 账号注销（自助注销，隐私指引承诺的删除权入口）
 *   · 本地存储 / 关于 / 其他
 */
const users = require("../../utils/users");
const storage = require("../../utils/storage");
const policy = require("../../utils/policy");
const accountClose = require("../../utils/account-close");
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
        user: null,
        contact: "",
        privacyDoc: null,
        storageUsage: [],
        storageKB: 0,
        /* 注销状态 */
        canClose: false,
        closeBlockers: [],
    },
    onShow() {
        applyNav(this);
        const user = users.currentUser();
        const closeState = accountClose.checkCloseAccount(user ? user.id : null);
        this.setData({
            loggedIn: !!user,
            user: user,
            contact: user ? users.contactOf(user.id) : "",
            privacyDoc: policy.POLICY_DOCS.PRIVACY || null,
            storageUsage: storage.usage(),
            storageKB: Math.round((storage.totalSize() / 1024) * 10) / 10,
            canClose: closeState.canClose,
            closeBlockers: closeState.blockers,
        });
    },
    onContactInput(e) {
        this.setData({ contact: e.detail.value });
    },
    onSaveContact() {
        const user = this.data.user;
        if (!user)
            return;
        const res = users.updateContact(user.id, this.data.contact);
        if (!res.ok) {
            wx.showToast({ title: res.error, icon: "none" });
            return;
        }
        wx.showToast({ title: "已保存", icon: "success" });
        this.setData({ contact: this.data.contact });
    },
    onGoLogin() {
        wx.navigateTo({ url: "/pages/login/login" });
    },
    onGoPrivacy() {
        wx.navigateTo({ url: "/pages/rules/rules?key=PRIVACY" });
    },
    onGoRules() {
        wx.navigateTo({ url: "/pages/rules/rules" });
    },
    onGoAppeal() {
        wx.navigateTo({ url: "/pages/appeal/appeal" });
    },
    onGoContact() {
        wx.navigateTo({ url: "/pages/contact/contact" });
    },
    onGoNotifySettings() {
        wx.navigateTo({ url: "/pages/messages/messages?settings=1" });
    },
    onGoService() {
        wx.navigateTo({ url: "/pages/service/service" });
    },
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
                this.onShow();
            },
        });
    },
    /* ---------- 注销账号 ---------- */
    onCloseAccount() {
        const user = this.data.user;
        if (!user)
            return;
        /* 有阻塞项时直接说明原因，不进入确认流程 */
        if (!this.data.canClose) {
            const reasons = this.data.closeBlockers.map((b) => b.reason).join("\n");
            wx.showModal({
                title: "暂时无法注销",
                content: reasons,
                showCancel: false,
                confirmColor: "#ae112a",
            });
            return;
        }
        wx.showModal({
            title: "注销账号",
            content: "注销后将立即清除本机保存的账号资料、联系方式与登录态，评价内容、联系方式申请留言与申诉补充说明也会一并删除，且不可恢复。\n\n已完成的历史委托与信誉记录将按隐私指引的保存期限保留，注销满 6 个月后由服务端删除或匿名化。",
            confirmText: "确认注销",
            confirmColor: "#ae112a",
            success: (r) => {
                if (!r.confirm)
                    return;
                const res = accountClose.closeAccount(user.id);
                if (!res.ok) {
                    wx.showToast({ title: res.error, icon: "none" });
                    return;
                }
                wx.showToast({ title: "账号已注销", icon: "success" });
                setTimeout(() => {
                    wx.switchTab({ url: "/pages/index/index" });
                }, 800);
            },
        });
    },
    onClearData() {
        wx.showModal({
            title: "清空本地数据",
            content: "会清除本机保存的全部订单、接单、评价与通知记录，且不可恢复。建议仅在调试时使用。",
            confirmColor: "#ae112a",
            success: (r) => {
                if (!r.confirm)
                    return;
                storage.clearAll();
                wx.showToast({ title: "已清空", icon: "success" });
                setTimeout(() => {
                    wx.switchTab({ url: "/pages/index/index" });
                }, 600);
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
});
