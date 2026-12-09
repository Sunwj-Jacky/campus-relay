/**
 * 脱敏与注销逻辑的单元测试
 * ------------------------------------------------------------
 * 用法：node scripts/test-mp-rules.cjs
 *
 * 覆盖：
 *   1. 联系方式脱敏（手机号 / 微信号 / 短值 / 空值）
 *   2. 账号注销的阻塞判定
 *   3. 账号注销实际清除的内容
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const MP = path.join(ROOT, "miniprogram");

const errs = [];
let pass = 0;

function check(name, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    pass++;
  } else {
    errs.push(`${name}\n    期望: ${e}\n    实际: ${a}`);
  }
}

/* ============================================================
 * 1. 脱敏
 * ============================================================ */
const { maskContact, contactKind } = require(path.join(MP, "utils/contact-mask.js"));

check("手机号脱敏", maskContact("13812348888"), "138****88");
check("手机号脱敏（11位）", maskContact("15612345677"), "156****77");
check("手机号带空格", maskContact("138 1234 8888"), "138****88");
check("微信号脱敏", maskContact("campus_2026"), "ca****26");
check("微信号（短）", maskContact("wx_abc"), "wx****");
check("超短值全掩", maskContact("abc"), "***");
check("空值", maskContact(""), "");
check("undefined", maskContact(undefined), "");
check("类型-手机号", contactKind("13812348888"), "phone");
check("类型-微信号", contactKind("campus_2026"), "wechat");
check("类型-其他", contactKind("邮箱@a.com"), "other");

/* ============================================================
 * 2 & 3. 注销
 * ============================================================ */
/* wx.storage 桩 */
const store = {};
global.wx = {
  setStorageSync: (k, v) => { store[k] = v; },
  getStorageSync: (k) => (k in store ? store[k] : ""),
  removeStorageSync: (k) => { delete store[k]; },
  clearStorageSync: () => { Object.keys(store).forEach((k) => delete store[k]); },
  getStorageInfoSync: () => ({ keys: Object.keys(store), currentSize: 0, limitSize: 10240 }),
};

const NS = "campus-relay.";
store[NS + "registry"] = JSON.stringify({
  U000501: { id: "U000501", name: "甲", contact: "13812348888" },
  U000502: { id: "U000502", name: "乙", contact: "wx_alpha" },
});
store[NS + "session"] = JSON.stringify({ id: "U000501", name: "甲" });
store[NS + "ops"] = JSON.stringify({
  acceptances: {
    "1": { taskId: 1, acceptorId: "U000501", endType: null },
    "2": { taskId: 2, acceptorId: "U000502", endType: "COMPLETED" },
  },
  submittedAppeals: {
    "1": { id: 1, appellantId: "U000501", status: "PENDING" },
  },
  contactRequests: {
    "1": { id: 1, requesterId: "U000502", targetId: "U000501", status: "PENDING" },
  },
  reviews: {
    "1": { id: 1, reviewerId: "U000501", content: "东西送到了，态度也好" },
  },
});

const accountClose = require(path.join(MP, "utils/account-close.js"));

/* 有进行中委托 + 待处理申诉 + 待处理联系方式申请 → 不可注销 */
let state = accountClose.checkCloseAccount("U000501");
check("有阻塞项时不可注销", state.canClose, false);
check("阻塞项数量", state.blockers.length, 3);
check("进行中委托数", state.runningTasks, 1);
check("待处理申诉数", state.pendingAppeals, 1);
check("待处理联系方式申请数", state.pendingContacts, 1);

/* 阻塞时执行注销应失败 */
let res = accountClose.closeAccount("U000501");
check("阻塞时注销失败", res.ok, false);
check("阻塞时注销不删数据", JSON.parse(store[NS + "registry"])["U000501"] !== undefined, true);

/* 清空阻塞后可以注销 */
store[NS + "ops"] = JSON.stringify({
  acceptances: { "2": { taskId: 2, acceptorId: "U000502", endType: "COMPLETED" } },
  submittedAppeals: {},
  contactRequests: {},
  reviews: { "1": { id: 1, reviewerId: "U000501", content: "东西送到了" } },
});

state = accountClose.checkCloseAccount("U000501");
check("无阻塞时可注销", state.canClose, true);
check("无阻塞时阻塞项为空", state.blockers.length, 0);

res = accountClose.closeAccount("U000501");
check("注销成功", res.ok, true);
check("账号资料已删除", JSON.parse(store[NS + "registry"])["U000501"], undefined);
check("其他账号保留", JSON.parse(store[NS + "registry"])["U000502"] !== undefined, true);
check("登录态已清除", store[NS + "session"], undefined);
check("评价内容已删除", JSON.parse(store[NS + "ops"]).reviews["1"].content, undefined);
check("评价其他字段保留", JSON.parse(store[NS + "ops"]).reviews["1"].reviewerId, "U000501");

/* 未登录时注销应报错 */
check("未登录注销失败", accountClose.closeAccount(null).ok, false);

/* ============================================================
 * 4. Web 端与小程序端脱敏规则一致
 * ============================================================ */
const webSrc = fs.readFileSync(path.join(ROOT, "src/lib/contact-mask.ts"), "utf8");
const mpSrc = fs.readFileSync(path.join(MP, "utils/contact-mask.js"), "utf8");

[
  ["手机号前三位", "slice(0, 3)"],
  ["手机号后两位", "slice(-2)"],
  ["微信号前两位", "slice(0, 2)"],
].forEach(([label, snip]) => {
  check(`Web 端含「${label}」规则`, webSrc.includes(snip), true);
  check(`小程序端含「${label}」规则`, mpSrc.includes(snip), true);
});

/* ============================================================
 * 输出
 * ============================================================ */
if (errs.length) {
  console.log("✗ " + errs.length + " 个断言失败：");
  errs.forEach((e) => console.log("  - " + e));
  process.exit(1);
} else {
  console.log("✓ 全部 " + pass + " 个断言通过");
}
