/**
 * 平台规则
 * ------------------------------------------------------------
 * 文案与网页端完全一致（由 scripts/build-mp-policy.cjs 生成 policy.js）。
 * 目录：平台规则 / 计分标准 / 申诉流程 / 信誉分说明 / 使用条款 / 隐私政策
 */
const policy = require("../../utils/policy");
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
        list: policy.POLICY_LIST,
        active: "HOME_RULES_DOC",
        doc: null,
    },
    onLoad(query) {
        applyNav(this);
        const active = query && query.key ? query.key : "HOME_RULES_DOC";
        this.setData({ active: active, doc: policy.POLICY_DOCS[active] || null });
    },
    onTabTap(e) {
        const key = e.currentTarget.dataset.key;
        this.setData({ active: key, doc: policy.POLICY_DOCS[key] || null });
        wx.pageScrollTo({ scrollTop: 0, duration: 200 });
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
