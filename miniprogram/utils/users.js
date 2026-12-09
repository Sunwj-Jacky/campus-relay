/**
 * 用户 —— 注册 / 登录 / 档案
 * ------------------------------------------------------------
 * 与 Web 端 src/lib/auth-service.ts 行为完全一致：
 *   · 登录 = 学号 + 密码
 *   · 注册 = 用户名 + 学号 + 联系方式 + 密码 + 确认密码
 *   · 学号是 10 位数字，唯一，作为账户主码与登录名
 *   · 用户名允许重名，仅用于平台内展示
 *
 * 小程序不含预置用户数据，所有账号由用户自行注册。
 * 后端接入后，注册/登录改为服务端接口（见 session.js 的 wxLogin）。
 *
 * 隐私合规：
 *   · 学号仅用于注册登录、身份核验与账户管理，不向其他用户公开展示
 *   · 联系方式默认对其他用户隐藏，仅在双方同意后于该笔委托内展示
 */
const storage = require("./storage");
const { KEYS } = require("./storage");
const { setSession, getSession, isLoggedIn, logout } = require("./session");
const { nowStamp } = require("./notifications");
const { maskContact } = require("./contact-mask");
/** 密码规则（与 Web 端 checkPasswordStrength 一致）：至少 8 位，含字母与数字 */
function checkPasswordStrength(pwd) {
    if (!pwd || pwd.length < 8)
        return { ok: false, msg: "密码至少 8 位" };
    if (!/[a-zA-Z]/.test(pwd))
        return { ok: false, msg: "密码需包含字母" };
    if (!/\d/.test(pwd))
        return { ok: false, msg: "密码需包含数字" };
    return { ok: true, msg: "强度合格" };
}
/** 读取全部档案（key = 学号） */
function allProfiles() {
    const v = storage.get(KEYS.registry, {});
    return v && typeof v === "object" ? v : {};
}
/** 保存全部档案 */
function writeProfiles(map) {
    storage.set(KEYS.registry, map);
}
/** 学号格式校验：必须为 10 位数字 */
function checkStudentNo(no) {
    const v = (no || "").trim();
    if (!v)
        return { ok: false, msg: "请填写学号" };
    if (!/^\d{10}$/.test(v))
        return { ok: false, msg: "学号应为 10 位数字，如 2024201578" };
    return { ok: true, msg: "格式正确" };
}
/**
 * 注册一个新账号。
 * @param input { name, studentNo, password, confirmPassword, contact }
 * @returns { ok, user } | { ok:false, error }
 */
function register(input) {
    const name = (input.name || "").trim();
    const studentNo = (input.studentNo || "").trim();
    const contact = (input.contact || "").trim();
    const pwd = input.password || "";
    const pwd2 = input.confirmPassword === undefined ? pwd : (input.confirmPassword || "");
    if (!name)
        return { ok: false, error: "请输入用户名" };
    if (name.length > 20)
        return { ok: false, error: "用户名过长" };
    const noCheck = checkStudentNo(studentNo);
    if (!noCheck.ok)
        return { ok: false, error: noCheck.msg };
    const profiles = allProfiles();
    /* 学号唯一 —— 重复时明确提示 */
    if (Object.keys(profiles).some((k) => profiles[k].id === studentNo)) {
        return { ok: false, error: "该学号已注册，请直接登录" };
    }
    if (!contact)
        return { ok: false, error: "请填写联系方式（微信号或手机号）" };
    if (contact.length > 40)
        return { ok: false, error: "联系方式过长" };
    if (pwd !== pwd2)
        return { ok: false, error: "两次输入的密码不一致" };
    const pwdCheck = checkPasswordStrength(pwd);
    if (!pwdCheck.ok)
        return { ok: false, error: pwdCheck.msg };
    const profile = {
        id: studentNo,
        name: name,
        password: pwd,
        contact: contact,
        role: "student",
        registeredAt: nowStamp(),
    };
    writeProfiles(Object.assign(Object.assign({}, profiles), { [studentNo]: profile }));
    /* 注册后直接登录 */
    const session = { id: studentNo, name: profile.name, contact: profile.contact, role: profile.role };
    setSession(session);
    return { ok: true, user: session };
}
/**
 * 登录（学号 + 密码）。
 * 正式上线后应改为 wx.login + code2Session（见 session.js）。
 */
function login(input) {
    const studentNo = (input.studentNo || "").trim();
    const pwd = input.password || "";
    if (!studentNo)
        return { ok: false, error: "请输入学号" };
    if (!/^\d{10}$/.test(studentNo))
        return { ok: false, error: "学号应为 10 位数字，请检查后重试" };
    if (!pwd)
        return { ok: false, error: "请输入密码" };
    const profiles = allProfiles();
    const p = profiles[studentNo] ||
        Object.keys(profiles)
            .map((k) => profiles[k])
            .find((x) => x && x.id === studentNo) ||
        null;
    /* 不区分「账号不存在」与「密码错误」，避免账号枚举 */
    if (!p || p.password !== pwd) {
        return { ok: false, error: "学号或密码不正确" };
    }
    const session = { id: p.id, name: p.name, contact: p.contact, role: p.role || "student" };
    setSession(session);
    return { ok: true, user: session };
}
/**
 * 是否管理员。
 * 管理员账号在注册档案里标记 role = "admin"；
 * 后端接入后由服务端返回的 role 字段决定。
 */
function isAdmin(studentId) {
    const s = getSession();
    if (s && s.id === studentId && s.role === "admin")
        return true;
    const profiles = allProfiles();
    const key = Object.keys(profiles).find((k) => profiles[k].id === studentId);
    return !!(key && profiles[key].role === "admin");
}
/**
 * 设置账号角色（管理员在后台给自己或他人调整时使用）。
 */
function setRole(studentId, role) {
    const profiles = allProfiles();
    const key = Object.keys(profiles).find((k) => profiles[k].id === studentId);
    if (!key)
        return { ok: false, error: "用户不存在" };
    writeProfiles(Object.assign(Object.assign({}, profiles), {
        [key]: Object.assign(Object.assign({}, profiles[key]), { role: role }),
    }));
    const s = getSession();
    if (s && s.id === studentId) {
        setSession(Object.assign(Object.assign({}, s), { role: role }));
    }
    return { ok: true };
}
/** 退出登录 */
function signOut() {
    logout();
}
/** 当前用户 */
function currentUser() {
    return getSession();
}
/** 是否已登录 */
function loggedIn() {
    return isLoggedIn();
}
/** 按学号找人 */
function profileOf(studentId) {
    const profiles = allProfiles();
    const key = Object.keys(profiles).find((k) => profiles[k].id === studentId);
    return key ? profiles[key] : null;
}
/** 某人的公开档案（不含隐私字段） */
function publicProfile(studentId) {
    const p = profileOf(studentId);
    if (!p)
        return null;
    return {
        id: p.id,
        name: p.name,
        registeredAt: p.registeredAt,
    };
}
/**
 * 联系方式掩码。
 *
 * 官方规范（framework/security.md）与平台规则均要求：
 *   手机号、微信号**一律脱敏后展示**，即使对方已同意交换。
 *   完整值只能由用户主动点击「复制完整联系方式」取得。
 *
 * 完整值接口保留，供「复制」动作使用，不用于界面直接展示。
 */
function contactOf(studentId) {
    const p = profileOf(studentId);
    return p ? p.contact || "" : "";
}
/** 联系方式脱敏（手机号 → 前三位 + 后两位；微信号 → 首尾各两位） */
function maskedContact(studentId) {
    return maskContact(contactOf(studentId));
}
/** 更新联系方式 */
function updateContact(studentId, contact) {
    const profiles = allProfiles();
    const key = Object.keys(profiles).find((k) => profiles[k].id === studentId);
    if (!key)
        return { ok: false, error: "用户不存在" };
    writeProfiles(Object.assign(Object.assign({}, profiles), {
        [key]: Object.assign(Object.assign({}, profiles[key]), { contact: contact }),
    }));
    const s = getSession();
    if (s && s.id === studentId) {
        setSession(Object.assign(Object.assign({}, s), { contact: contact }));
    }
    return { ok: true };
}
module.exports = {
    allProfiles,
    register,
    login,
    signOut,
    currentUser,
    loggedIn,
    isAdmin,
    setRole,
    publicProfile,
    contactOf,
    maskedContact,
    updateContact,
    checkPasswordStrength,
    checkStudentNo,
    profileOf,
};
