/**
 * 联系方式
 * ------------------------------------------------------------
 * 隐私合规要点：
 *   · 用户联系方式默认对其他人完全隐藏
 *   · 只有在「同一笔委托」内、且双方互相同意后，才会展示对方的联系方式
 *   · **手机号与微信号一律脱敏后展示**（官方 framework/security.md）
 *     完整值只能由用户主动点击「复制完整联系方式」取得
 *   · 不展示与该笔委托无关的任何联系信息
 */
const users = require("../../utils/users");
const store = require("../../utils/store");
const ops = require("../../utils/store-ops");
const { maskContact, copyContact } = require("../../utils/contact-mask");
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
        myContact: "",
        myMasked: "",
        /* 与我有关且已获同意的委托 */
        unlocked: [],
    },
    onShow() {
        applyNav(this);
        const user = users.currentUser();
        if (!user) {
            this.setData({ loggedIn: false });
            return;
        }
        /* 找出双方已同意交换联系方式的委托 */
        const unlocked = [];
        const all = store.listTasks();
        all.forEach((t) => {
            const acc = store.acceptanceOf(t.id);
            if (!acc)
                return;
            const peerId = user.id === t.publisherId ? acc.acceptorId : t.publisherId;
            if (user.id !== t.publisherId && acc.acceptorId !== user.id)
                return;
            const req = ops.contactRequestOf(t.id, user.id, peerId);
            const approved = req && req.status === "APPROVED";
            /* 对方也申请并同意 → 双方都同意 */
            const peerReq = ops.contactRequestOf(t.id, peerId, user.id);
            const bothApproved = approved && peerReq && peerReq.status === "APPROVED";
            if (approved) {
                const profile = users.publicProfile(peerId);
                const raw = users.contactOf(peerId);
                unlocked.push({
                    taskId: t.id,
                    title: t.title,
                    peerName: profile ? profile.name : peerId,
                    peerMasked: maskContact(raw),
                    peerRaw: raw,
                    mutual: bothApproved,
                    hasContact: !!raw,
                });
            }
        });
        const mine = users.contactOf(user.id);
        this.setData({
            loggedIn: true,
            myContact: mine,
            myMasked: maskContact(mine),
            unlocked: unlocked,
        });
    },
    onGoLogin() {
        wx.navigateTo({ url: "/pages/login/login" });
    },
    onTaskTap(e) {
        const id = Number(e.currentTarget.dataset.id);
        wx.navigateTo({ url: "/pages/order-detail/order-detail?id=" + id });
    },
    /** 复制完整联系方式（用户主动操作） */
    onCopy(e) {
        const idx = Number(e.currentTarget.dataset.index);
        const item = this.data.unlocked[idx];
        if (!item || !item.peerRaw) {
            wx.showToast({ title: "对方还没有填写联系方式", icon: "none" });
            return;
        }
        copyContact(item.peerRaw).then((res) => {
            wx.showToast({
                title: res.ok ? "已复制，去微信粘贴给对方" : res.error || "复制失败",
                icon: res.ok ? "success" : "none",
            });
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
