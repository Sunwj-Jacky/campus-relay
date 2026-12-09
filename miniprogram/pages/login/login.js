/**
 * 登录 / 注册
 * ------------------------------------------------------------
 * 与 Web 端 src/app/mobile/auth-screen.tsx 完全一致：
 *   · 登录 = 学号 + 密码
 *   · 注册 = 用户名 + 学号 + 联系方式 + 密码 + 确认密码
 *   · 学号是 10 位数字，唯一，作为账户主码与登录名
 *   · 用户名允许重名
 *   · 注册时必须勾选同意《使用条款》与《隐私政策》
 *
 * 合规要点：
 *   · 官方要求「不能强制用户登录后才能使用小程序」
 *     —— 所以本小程序未登录也能浏览大厅，只有发布/接单等操作才要求登录
 *   · 首次要求输入学号时，清晰告知收集目的（仅用于登录与身份核验）
 *   · 收集的信息最小化：用户名 + 学号 + 联系方式 + 密码
 */
const users = require("../../utils/users");
const policy = require("../../utils/policy");
const config = require("../../utils/config");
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
        mode: "LOGIN", // LOGIN / REGISTER
        name: "",
        studentNo: "",
        password: "",
        password2: "",
        contact: "",
        showPwd: false,
        agreed: false,
        working: false,
        error: "",
        /* 微信昵称 / 手机号填充提示 */
        wechatHint: "",
        /* 忘记密码弹窗 */
        showForgot: false,
        forgotCopied: false,
        supportEmail: config.SUPPORT_EMAIL,
        supportName: config.SUPPORT_NAME,
        /* 条款弹层 */
        sheet: "", // "" / "terms" / "privacy"
        sheetTitle: "",
        sheetUpdated: "",
        sheetSubtitle: "",
        sheetSummary: [],
        sheetSections: [],
        sheetExpanded: false,
    },
    onLoad(query) {
        const patch = {};
        if (query && query.mode === "register")
            patch.mode = "REGISTER";
        /* 微信快捷注册带过来的昵称 / 手机号（如有） */
        if (query && query.name)
            patch.name = decodeURIComponent(query.name);
        if (query && query.contact)
            patch.contact = decodeURIComponent(query.contact);
        if (Object.keys(patch).length)
            this.setData(patch);
        /* 已登录直接返回 */
        if (users.loggedIn()) {
            this.goBack();
        }
        applyNav(this);
    },
    /**
     * 首次聚焦学号输入框时，告知收集学号的目的。
     * 只提示一次；这是《用户隐私保护指引》要求的「清晰告知」。
     */
    onStudentNoFocus() {
        let shown = false;
        try {
            shown = !!wx.getStorageSync("campus-relay.studentNoNotice");
        }
        catch (e) {
            shown = false;
        }
        if (shown)
            return;
        try {
            wx.setStorageSync("campus-relay.studentNoNotice", 1);
        }
        catch (e) {
            /* ignore */
        }
        wx.showModal({
            title: "关于学号",
            content: "平台收集你的学号，仅用于注册登录、身份核验与账户管理。学号不会向其他用户公开展示，也不会提供给任何第三方。请如实填写本人学号。",
            showCancel: false,
            confirmText: "我知道了",
            confirmColor: "#ae112a",
        });
    },
    onShow() {
        applyNav(this);
    },
    /** 顶栏返回 */
    onBack() {
        this.goBack();
    },
    goBack() {
        const pages = getCurrentPages();
        if (pages.length > 1) {
            wx.navigateBack();
            return;
        }
        wx.switchTab({ url: "/pages/index/index" });
    },
    /** 切换登录 / 注册 */
    onSwitchMode(e) {
        const mode = e.currentTarget.dataset.mode;
        if (!mode || mode === this.data.mode)
            return;
        this.setData({ mode: mode, error: "", agreed: false, wechatHint: "" });
    },
    onInput(e) {
        const field = e.currentTarget.dataset.field;
        this.setData({ [field]: e.detail.value, error: "" });
    },
    /** 学号输入：只保留数字并限制 10 位 */
    onStudentNoInput(e) {
        const v = (e.detail.value || "").replace(/\D/g, "").slice(0, 10);
        this.setData({ studentNo: v, error: "" });
        return v;
    },
    /** 显示 / 隐藏密码 */
    onTogglePwd() {
        this.setData({ showPwd: !this.data.showPwd });
    },
    /** 勾选条款 */
    onToggleAgree() {
        this.setData({ agreed: !this.data.agreed, error: "" });
    },
    /** 提交 */
    onSubmit() {
        if (this.data.working)
            return;
        const { mode, name, studentNo, password, password2, contact, agreed } = this.data;
        if (!studentNo.trim()) {
            this.setData({ error: "请输入学号" });
            return;
        }
        if (!/^\d{10}$/.test(studentNo.trim())) {
            this.setData({ error: "学号应为 10 位数字，请检查后重试" });
            return;
        }
        if (!password) {
            this.setData({ error: "请输入密码" });
            return;
        }
        if (mode === "REGISTER") {
            if (!name.trim()) {
                this.setData({ error: "请输入用户名" });
                return;
            }
            if (!contact.trim()) {
                this.setData({ error: "请填写联系方式（微信号或手机号）" });
                return;
            }
            if (password !== password2) {
                this.setData({ error: "两次输入的密码不一致" });
                return;
            }
            if (!agreed) {
                this.setData({ error: "请先阅读并勾选同意《使用条款》与《隐私政策》" });
                return;
            }
        }
        this.setData({ working: true, error: "" });
        const res = mode === "LOGIN"
            ? users.login({ studentNo: studentNo, password: password })
            : users.register({
                name: name,
                studentNo: studentNo,
                password: password,
                confirmPassword: password2,
                contact: contact,
            });
        if (!res.ok) {
            this.setData({ working: false, error: res.error });
            return;
        }
        wx.showToast({
            title: mode === "LOGIN" ? "登录成功" : "注册成功 · " + res.user.id,
            icon: "none",
            duration: 1800,
        });
        setTimeout(() => this.goBack(), 1200);
    },
    /**
     * 微信一键登录 / 快捷注册
     * ------------------------------------------------------------
     * 微信能提供的只有昵称（以及授权手机号时的号码），
     * 学号与密码仍然必须由用户本人设置：
     *   · 拿到昵称 → 填入用户名
     *   · 拿到手机号 → 填入联系方式
     *   · 没有手机号 → 联系方式留空，由用户补充
     * 然后切换到注册表单，让用户填写联系方式（如未填）、学号和密码。
     */
    onWechatLogin() {
        const apply = (nickName, phoneNumber) => {
            const rawName = (nickName || "").trim();
            /* 新版微信常返回「微信用户」这个匿名昵称，不能当成用户名 */
            const name = rawName && rawName !== "微信用户" ? rawName : "";
            const contact = (phoneNumber || "").trim();
            const patch = {
                mode: "REGISTER",
                error: "",
                wechatHint: name
                    ? contact
                        ? "已获取微信昵称与手机号，请补充学号并设置密码"
                        : "已获取微信昵称，请补充联系方式、学号并设置密码"
                    : "请点击用户名输入框选择微信昵称，并补充联系方式、学号与密码",
            };
            if (name)
                patch.name = name;
            if (contact)
                patch.contact = contact;
            this.setData(patch);
            wx.showToast({
                title: contact ? "请补充学号与密码" : "请补充联系方式、学号与密码",
                icon: "none",
                duration: 2000,
            });
        };
        /* getUserProfile 需要用户点击；拿不到昵称时走手动注册 */
        if (typeof wx.getUserProfile === "function") {
            wx.getUserProfile({
                desc: "用于快速填写用户名与联系方式",
                lang: "zh_CN",
                success: (res) => {
                    const info = (res && res.userInfo) || {};
                    /* 标准 getUserProfile 只返回昵称；若未来接了手机号授权，
                       phoneNumber 会一并带入联系方式 */
                    apply(info.nickName, info.phoneNumber || (res && res.phoneNumber) || "");
                },
                fail: () => apply("", ""),
            });
        }
        else {
            apply("", "");
        }
    },
    /* ---------- 忘记密码 ---------- */
    onOpenForgot() {
        this.setData({ showForgot: true, forgotCopied: false });
    },
    onCloseForgot() {
        this.setData({ showForgot: false });
    },
    onCopySupportEmail() {
        wx.setClipboardData({
            data: this.data.supportEmail,
            success: () => {
                this.setData({ forgotCopied: true });
                wx.showToast({ title: "邮箱已复制", icon: "none" });
            },
        });
    },
    /* ---------- 条款弹层 ---------- */
    onOpenTerms() {
        this.openSheet("TERMS");
    },
    onOpenPrivacy() {
        this.openSheet("PRIVACY");
    },
    openSheet(key) {
        const doc = policy.POLICY_DOCS[key];
        if (!doc)
            return;
        this.setData({
            sheet: key,
            sheetTitle: doc.title,
            sheetUpdated: doc.updated,
            sheetSubtitle: doc.subtitle,
            sheetSummary: key === "TERMS" ? policy.TERMS_SUMMARY : [],
            sheetSections: doc.sections || [],
            sheetExpanded: false,
        });
    },
    onExpandSheet() {
        this.setData({ sheetExpanded: true });
    },
    onCollapseSheet() {
        this.setData({ sheetExpanded: false });
    },
    onCloseSheet() {
        this.setData({ sheet: "", sheetExpanded: false });
    },
    /** 阻止遮罩层上的滑动穿透 */
    noop() { },
});
