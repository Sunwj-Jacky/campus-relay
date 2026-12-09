/**
 * 信誉与评价 —— 与 Web 端 /mobile/mine/credit 一致
 * ------------------------------------------------------------
 *   · 分数卡（分数 + 状态 + 计分说明）
 *   · 计分规则
 *   · 接单记录（带分值变动标记）
 *   · 我收到的评价（带分值变动标记）
 */
const ops = require("../../utils/store-ops");
const users = require("../../utils/users");
const store = require("../../utils/store");
const { CREDIT_BASE_SCORE, END_TYPE_LABEL, RATING_TEXT, REVIEW_CREDIT_DELTA } = require("../../utils/config");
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
        score: CREDIT_BASE_SCORE,
        delta: 0,
        scoreTitle: "信誉良好",
        reviews: [],
        acceptances: [],
        ratingText: RATING_TEXT,
    },
    onShow() {
        applyNav(this);
        const user = users.currentUser();
        if (!user) {
            this.setData({ loggedIn: false });
            return;
        }
        const delta = ops.creditDeltaOf(user.id);
        const score = CREDIT_BASE_SCORE + delta;
        /* 接单记录 —— 带分值变动 */
        const acceptances = ops
            .acceptedOf(user.id)
            .map((a) => {
            let d = 0;
            if (a.endType === "COMPLETED")
                d = 2;
            else if (a.endType === "AGENT_WITHDRAW" || a.endType === "TIMEOUT")
                d = -5;
            const task = store.getTask(a.taskId);
            return {
                id: a.id,
                taskId: a.taskId,
                title: task ? task.title : "委托 #" + a.taskId,
                endLabel: a.endType ? END_TYPE_LABEL[a.endType] || a.endType : "进行中",
                at: a.endedAt || a.acceptedAt,
                reason: a.endReason || "",
                delta: d,
            };
        })
            .sort((x, y) => (x.at < y.at ? 1 : -1));
        /* 我收到的评价 */
        const reviews = ops.reviewsOfStudent(user.id).map((r) => ({
            id: r.id,
            taskId: r.taskId,
            title: (store.getTask(r.taskId) || {}).title || "委托 #" + r.taskId,
            rating: r.rating,
            ratingLabel: RATING_TEXT[r.rating] || r.rating,
            content: r.content || "",
            createdAt: r.createdAt,
            delta: REVIEW_CREDIT_DELTA[r.rating] || 0,
        }));
        this.setData({
            loggedIn: true,
            score: score,
            delta: delta,
            scoreTitle: score >= 100 ? "信誉良好" : "信誉需改善",
            acceptances: acceptances,
            reviews: reviews,
        });
    },
    onGoLogin() {
        wx.navigateTo({ url: "/pages/login/login" });
    },
    onGoRules() {
        wx.navigateTo({ url: "/pages/rules/rules?key=REPUTATION" });
    },
    onTaskTap(e) {
        const id = Number(e.currentTarget.dataset.id);
        wx.navigateTo({ url: "/pages/order-detail/order-detail?id=" + id });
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
