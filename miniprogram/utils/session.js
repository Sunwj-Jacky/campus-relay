/**
 * 登录态 —— 会话读写
 * ------------------------------------------------------------
 * 官方登录流程（framework/open-ability/login.md）：
 *   1. wx.login() 拿到临时登录凭证 code
 *   2. 服务端用 code 调 code2Session，换取 openid / unionid / session_key
 *   3. 服务端生成自定义登录态（token），返回给小程序
 *
 * 安全要求（framework/security.md）：
 *   · session_key 绝不能下发到小程序
 *   · AppSecret 绝不能放进小程序包
 *   · 鉴权必须在服务端做，不能靠前端隐藏按钮
 *
 * 后端未接入时，本模块用本地演示账号完成登录，
 * 但**保留完整的服务端登录入口**，接入后端即可切换。
 */
const storage = require("./storage");
const { KEYS } = require("./storage");
/* 注意：api.js 依赖本模块的 getToken，若此处顶层 require("./api") 会形成循环依赖。
 * 因此改为在 wxLogin 内部按需加载。 */
/** 读取当前会话（兼容旧版 S000001 形式的学号） */
function getSession() {
    const s = storage.get(KEYS.session, null);
    if (!s || !s.id)
        return s;
    const m = /^S(\d{6})$/.exec(s.id);
    if (!m)
        return s;
    const sid = "2024" + m[1];
    const next = Object.assign(Object.assign({}, s), { id: sid, studentId: sid });
    storage.set(KEYS.session, next);
    return next;
}
/** 读取 token */
function getToken() {
    const s = getSession();
    return (s && s.token) || "";
}
/** 是否已登录 */
function isLoggedIn() {
    const s = getSession();
    return !!(s && s.id);
}
/** 保存会话 */
function setSession(user) {
    storage.set(KEYS.session, user);
}
/** 退出登录（清除本机会话） */
function logout() {
    storage.remove(KEYS.session);
}
/**
 * 微信登录 —— 获取 code 并换取服务端登录态。
 * 后端未接入时返回 { ok: false, error: "后端未接入" }，
 * 由调用方回退到演示账号登录。
 */
function wxLogin() {
    return new Promise((resolve) => {
        /* 按需加载，避免与 api.js 形成循环依赖 */
        const { post } = require("./api");
        wx.login({
            success(res) {
                if (!res.code) {
                    resolve({ ok: false, error: "获取登录凭证失败" });
                    return;
                }
                post("/api/auth/wechat-login", { code: res.code })
                    .then((data) => {
                    if (data && data.token && data.user) {
                        setSession(Object.assign(Object.assign({}, data.user), { token: data.token }));
                        resolve({ ok: true, user: data.user });
                    }
                    else {
                        resolve({ ok: false, error: (data && data.message) || "登录失败" });
                    }
                })
                    .catch((err) => resolve({ ok: false, error: err.message || "登录失败" }));
            },
            fail() {
                resolve({ ok: false, error: "微信登录失败" });
            },
        });
    });
}
module.exports = {
    getSession,
    getToken,
    isLoggedIn,
    setSession,
    logout,
    wxLogin,
};
