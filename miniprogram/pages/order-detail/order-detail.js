/**
 * 订单详情
 * ------------------------------------------------------------
 * 与 Web 端 /mobile/order/[id] 一致：
 *   · 订单信息 + 地图路线
 *   · 接单 / 释放接单 / 退出接单 / 取消委托
 *   · 上传取物与送达凭证
 *   · 双方确认
 *   · 发布人评价（满意 +1 / 一般 0 / 不满意 −3）
 *   · 联系方式交换（双方同意后才展示）
 */
const store = require("../../utils/store");
const ops = require("../../utils/store-ops");
const view = require("../../utils/view");
const users = require("../../utils/users");
const media = require("../../utils/media");
const subscribe = require("../../utils/subscribe");
const config = require("../../utils/config");
const { maskContact, copyContact } = require("../../utils/contact-mask");
const { onPrivacyAgreed, onPrivacyRejected } = require("../../utils/privacy-gate");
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
        taskId: 0,
        task: null,
        acceptance: null,
        review: null,
        state: "",
        stateLabel: "",
        stateTone: "",
        /* 身份 */
        isPublisher: false,
        isAcceptor: false,
        me: null,
        /* 评价 */
        showReview: false,
        rating: "GOOD",
        reviewContent: "",
        ratings: [
            { key: "GOOD", label: "满意", delta: "+1", tone: "m-tag-green" },
            { key: "NEUTRAL", label: "一般", delta: "0", tone: "m-tag-gray" },
            { key: "BAD", label: "不满意", delta: "−3", tone: "m-tag-red" },
        ],
        /* 联系方式 */
        contactRequest: null,
        peerContact: "",
        peerContactRaw: "",
        showContact: false,
        /* 收到的联系方式申请（待处理） */
        inbox: [],
        /* 凭证 */
        showEvidencePicker: false,
        evidenceStage: "PICKUP",
        uploading: false,
        /* 隐私 */
        showPrivacy: false,
    },
    onLoad(query) {
        applyNav(this);
        this.setData({ taskId: Number(query.id || 0) });
    },
    onShow() {
        applyNav(this);
        this.refresh();
    },
    refresh() {
        const task = store.getTask(this.data.taskId);
        if (!task) {
            this.setData({ task: null });
            return;
        }
        const acc = store.acceptanceOf(task.id);
        const me = users.currentUser();
        const d = view.decorateTask(task, acc);
        /* 联系方式申请 */
        let contactRequest = null;
        let peerContact = "";
        let peerContactRaw = "";
        if (acc && me) {
            const peerId = me.id === task.publisherId ? acc.acceptorId : task.publisherId;
            contactRequest = ops.contactRequestOf(task.id, me.id, peerId);
            if (contactRequest && contactRequest.status === "APPROVED") {
                peerContactRaw = users.contactOf(peerId);
                /* 脱敏展示（官方 framework/security.md） */
                peerContact = maskContact(peerContactRaw);
            }
        }
        this.setData({
            task: d,
            acceptance: acc,
            review: ops.reviewOf(task.id),
            state: d.state,
            stateLabel: d.stateLabel,
            stateTone: d.stateTone,
            isPublisher: !!(me && task.publisherId === me.id),
            isAcceptor: !!(me && acc && acc.acceptorId === me.id),
            me: me,
            contactRequest: contactRequest,
            peerContact: peerContact,
            peerContactRaw: peerContactRaw,
            inbox: me ? this.buildInbox(me) : [],
        });
    },
    /** 我收到的联系方式申请（带委托编号与标题） */
    buildInbox(me) {
        return ops.contactRequestsFor(me.id).map((r) => {
            const t = store.getTask(r.taskId);
            const p = users.publicProfile(r.requesterId);
            return {
                id: r.id,
                name: p ? p.name : r.requesterId,
                createdAt: r.createdAt,
                code: t ? store.codeOf(t.id) : "",
                taskTitle: t ? t.title : "",
            };
        });
    },
    /* ---------- 操作 ---------- */
    onAccept() {
        const me = this.data.me;
        if (!me) {
            wx.navigateTo({ url: "/pages/login/login" });
            return;
        }
        const res = store.acceptTask(this.data.taskId, me.id, users.allProfiles());
        if (!res.ok) {
            wx.showToast({ title: res.error, icon: "none" });
            return;
        }
        wx.showToast({ title: "接单成功", icon: "success" });
        /* 订阅订单进度与超时提醒 */
        subscribe.requestSubscribe(subscribe.SUBSCRIBE_PRESETS.accept);
        this.refresh();
    },
    onRelease() {
        const me = this.data.me;
        if (!me)
            return;
        const res = store.releaseAcceptor(this.data.taskId, me.id, users.allProfiles());
        if (!res.ok) {
            wx.showToast({ title: res.error, icon: "none" });
            return;
        }
        wx.showToast({ title: "已取消接单", icon: "success" });
        this.refresh();
    },
    onWithdraw() {
        const me = this.data.me;
        if (!me)
            return;
        wx.showModal({
            title: "退出接单",
            content: "退出后这一单将重新放回待接单状态，你的信誉分会 −5。确定退出吗？",
            confirmColor: "#ae112a",
            success: (r) => {
                if (!r.confirm)
                    return;
                const res = store.withdrawAcceptance(this.data.taskId, me.id, users.allProfiles());
                if (!res.ok) {
                    wx.showToast({ title: res.error, icon: "none" });
                    return;
                }
                wx.showToast({ title: "已退出接单", icon: "success" });
                this.refresh();
            },
        });
    },
    onCancelTask() {
        const me = this.data.me;
        if (!me)
            return;
        wx.showModal({
            title: "取消委托",
            content: "取消后信誉分会 −5，接单人的接单也会结束。确定取消吗？",
            confirmColor: "#ae112a",
            success: (r) => {
                if (!r.confirm)
                    return;
                const res = store.cancelTask(this.data.taskId, me.id, users.allProfiles());
                if (!res.ok) {
                    wx.showToast({ title: res.error, icon: "none" });
                    return;
                }
                wx.showToast({ title: "已取消委托", icon: "success" });
                this.refresh();
            },
        });
    },
    /* ---------- 凭证 ---------- */
    /** 切换凭证阶段（取物 / 送达） */
    onEvidenceStageTap(e) {
        const stage = e.currentTarget.dataset.stage;
        if (!stage)
            return;
        this.setData({ evidenceStage: stage });
    },
    /** 滚动到凭证区（已结束订单看凭证与收益） */
    onGoEvidence() {
        wx.pageScrollTo({ selector: ".od-ev-section", duration: 300 });
    },
    onEvidenceTap(e) {
        this.setData({
            evidenceStage: e.currentTarget.dataset.stage,
            showEvidencePicker: true,
        });
    },
    onEvidenceCancel() {
        this.setData({ showEvidencePicker: false });
    },
    onEvidenceConfirm() {
        const stage = this.data.evidenceStage;
        const me = this.data.me;
        if (!me) {
            wx.navigateTo({ url: "/pages/login/login" });
            return;
        }
        this.setData({ showEvidencePicker: false, uploading: true });
        media
            .pickAndUpload("evidence", 1)
            .then((files) => {
            if (!files.length) {
                this.setData({ uploading: false });
                return;
            }
            const res = store.uploadEvidence(this.data.taskId, stage, files[0], users.allProfiles());
            this.setData({ uploading: false });
            if (!res.ok) {
                wx.showToast({ title: res.error, icon: "none" });
                return;
            }
            wx.showToast({ title: "凭证已上传", icon: "success" });
            subscribe.requestSubscribe(subscribe.SUBSCRIBE_PRESETS.evidence);
            this.refresh();
        })
            .catch((err) => {
            this.setData({ uploading: false });
            wx.showToast({ title: err.message || "上传失败", icon: "none" });
        });
    },
    /* ---------- 确认 ---------- */
    onConfirm(e) {
        const by = e.currentTarget.dataset.by;
        const res = store.confirmDelivery(this.data.taskId, by, users.allProfiles());
        if (!res.ok) {
            wx.showToast({ title: res.error, icon: "none" });
            return;
        }
        wx.showToast({ title: "已确认", icon: "success" });
        subscribe.requestSubscribe(subscribe.SUBSCRIBE_PRESETS.confirm);
        this.refresh();
    },
    /* ---------- 评价 ---------- */
    onOpenReview() {
        this.setData({ showReview: true, rating: "GOOD", reviewContent: "" });
    },
    onCloseReview() {
        this.setData({ showReview: false });
    },
    onRatingTap(e) {
        this.setData({ rating: e.currentTarget.dataset.key });
    },
    onReviewContent(e) {
        this.setData({ reviewContent: e.detail.value });
    },
    onSubmitReview() {
        const me = this.data.me;
        if (!me)
            return;
        const res = ops.submitReview({
            taskId: this.data.taskId,
            reviewerId: me.id,
            rating: this.data.rating,
            content: this.data.reviewContent,
        }, users.allProfiles());
        if (!res.ok) {
            wx.showToast({ title: res.error, icon: "none" });
            return;
        }
        this.setData({ showReview: false });
        wx.showToast({ title: "评价已提交", icon: "success" });
        this.refresh();
    },
    /* ---------- 联系方式 ---------- */
    onRequestContact() {
        const me = this.data.me;
        if (!me) {
            wx.navigateTo({ url: "/pages/login/login" });
            return;
        }
        const task = store.getTask(this.data.taskId);
        const acc = store.acceptanceOf(this.data.taskId);
        if (!acc)
            return;
        const peerId = me.id === task.publisherId ? acc.acceptorId : task.publisherId;
        const res = ops.requestContact(this.data.taskId, me.id, peerId, "", users.allProfiles());
        if (!res.ok) {
            wx.showToast({ title: res.error, icon: "none" });
            return;
        }
        wx.showToast({ title: "申请已发送", icon: "success" });
        subscribe.requestSubscribe(["CONTACT_REQUEST"]);
        this.refresh();
    },
    /** 处理收到的联系方式申请（同意 / 拒绝） */
    onResolveInbox(e) {
        const me = this.data.me;
        const id = e.currentTarget.dataset.id;
        const status = e.currentTarget.dataset.status;
        if (!me || !id)
            return;
        const res = ops.resolveContactRequest(id, status, me.id, users.allProfiles());
        if (!res.ok) {
            wx.showToast({ title: res.error, icon: "none" });
            return;
        }
        wx.showToast({
            title: status === "APPROVED" ? "已同意交换" : "已拒绝",
            icon: "success",
        });
        this.refresh();
    },
    onResolveContact(e) {
        const me = this.data.me;
        const status = e.currentTarget.dataset.status;
        const req = this.data.contactRequest;
        if (!req || !me)
            return;
        const res = ops.resolveContactRequest(req.id, status, me.id, users.allProfiles());
        if (!res.ok) {
            wx.showToast({ title: res.error, icon: "none" });
            return;
        }
        wx.showToast({
            title: status === "APPROVED" ? "已同意交换" : "已拒绝",
            icon: "success",
        });
        this.refresh();
    },
    /** 复制完整联系方式（用户主动操作） */
    onCopyContact() {
        const raw = this.data.peerContactRaw;
        if (!raw) {
            wx.showToast({ title: "对方还没有填写联系方式", icon: "none" });
            return;
        }
        copyContact(raw).then((res) => {
            wx.showToast({
                title: res.ok ? "已复制，去微信粘贴给对方" : res.error || "复制失败",
                icon: res.ok ? "success" : "none",
            });
        });
    },
    /* ---------- 申诉 ---------- */
    onGoAppeal() {
        wx.navigateTo({ url: "/pages/appeal/appeal?taskId=" + this.data.taskId });
    },
    onPrivacyAgree() {
        onPrivacyAgreed(this);
    },
    onPrivacyReject() {
        onPrivacyRejected(this);
    },
    /** 阻止遮罩层上的滑动穿透 */
    noop() { },
    /** 回首页 */
    onGoHome() {
        wx.switchTab({ url: "/pages/index/index" });
    },
    /** 返回上一页 */
    onBack() {
        const pages = getCurrentPages();
        if (pages.length > 1) {
            wx.navigateBack();
            return;
        }
        wx.switchTab({ url: "/pages/orders/orders" });
    },
});
