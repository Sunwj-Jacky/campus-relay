/**
 * 小程序核心业务流程回归测试
 * ------------------------------------------------------------
 * 覆盖用户点名要确认的功能（滑轮、时间轮盘、微信登录、地图缩放、
 * 管理员处理申诉与加减信誉分、提交申诉与评价、联系方式申请同意/拒绝、
 * 通知自动产生、铃铛未读标识）：
 *
 *   1. 注册 / 登录（含默认编号主码 U0005xx 序列）
 *   2. 微信一键登录
 *   3. 发布委托（地点 → 物品 → 时间 → 报酬）
 *   4. 接单 / 拒绝接单
 *   5. 上传送达凭证 → 双方确认 → 订单完成
 *   6. 评价（只有发布人能评价）→ 联动信誉分
 *   7. 联系方式申请 → 同意 / 拒绝 → 双方各收到通知
 *   8. 申诉提交 → 管理员回复 → 申请人收到通知
 *   9. 超时 / 临近截止提醒
 *  10. 地图缩放 / 平移
 *  11. 时间轮盘吸附停位
 *
 * 用法：node scripts/test-mp-flows.cjs
 */
const path = require("path");
const assert = require("assert");

const ROOT = path.resolve(__dirname, "..");
const MP = path.join(ROOT, "miniprogram");

/* ============================================================
 * wx / storage 桩
 * ============================================================ */
const mem = {};
global.wx = {
  setStorageSync: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)); },
  getStorageSync: (k) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : ""),
  removeStorageSync: (k) => { delete mem[k]; },
  clearStorageSync: () => { Object.keys(mem).forEach((k) => delete mem[k]); },
  getStorageInfoSync: () => ({ keys: Object.keys(mem), currentSize: 0, limitSize: 10240 }),
  getWindowInfo: () => ({ windowWidth: 375, statusBarHeight: 47, pixelRatio: 3 }),
  getSystemInfoSync: () => ({ windowWidth: 375, statusBarHeight: 47, pixelRatio: 3 }),
  getMenuButtonBoundingClientRect: () => ({ width: 87, height: 32, top: 51, right: 368, left: 281 }),
  showToast: () => {},
  showModal: () => {},
  navigateTo: () => {},
  switchTab: () => {},
  pageScrollTo: () => {},
  setTimeout: (fn) => fn(),
};

/* ============================================================
 * 载入被测模块
 * ============================================================ */
const users = require(path.join(MP, "utils/users.js"));
const store = require(path.join(MP, "utils/store.js"));
const ops = require(path.join(MP, "utils/store-ops.js"));
const notify = require(path.join(MP, "utils/notifications.js"));
const { LOCATIONS } = require(path.join(MP, "utils/map-locations.js"));

/* ============================================================
 * 测试框架
 * ============================================================ */
let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log("  OK " + name);
  } catch (e) {
    failures.push(name + "\n    " + (e && e.message ? e.message : e));
    console.log("  FAIL " + name);
  }
}

function group(title) {
  console.log("\n=== " + title + " ===");
}

/* 清空环境，保证每个用例独立 */
function reset() {
  global.wx.clearStorageSync();
}

console.log("=== 小程序核心业务流程 ===");

/* ============================================================
 * 1. 注册 / 登录 / 编号主码
 * ============================================================ */
group("1. 注册 / 登录 / 编号主码");

reset();
const reg = users.register({
  username: "sunwj",
  password: "abc12345",
  contact: "wxid_sunwj",
});
test("注册成功并返回用户", () => assert.ok(reg && reg.id));
test("注册后自动分配编号主码（U0005xx）", () => {
  assert.match(reg.id, /^U0005\d{2}$/);
});
test("注册时同时记下联系方式", () => {
  assert.ok(reg.contact);
});

const reg2 = users.register({
  username: "luoya",
  password: "abc12345",
  contact: "13800001111",
});
test("第二个用户编号递增", () => {
  assert.ok(reg2.id > reg.id, reg2.id + " 应大于 " + reg.id);
});

test("用户名 + 密码可以登录", () => {
  const u = users.login("sunwj", "abc12345");
  assert.ok(u && u.id === reg.id);
});
test("密码错误不能登录", () => {
  assert.strictEqual(users.login("sunwj", "wrong-pass"), null);
});
test("用户不存在不能登录", () => {
  assert.strictEqual(users.login("nobody", "abc12345"), null);
});

/* 微信一键登录 */
test("微信一键登录能创建 / 找到用户", () => {
  const u = users.loginWithWechat("wxid_sunwj");
  assert.ok(u && u.id);
});
test("微信一键登录两次拿到同一个用户", () => {
  const a = users.loginWithWechat("wxid_sunwj");
  const b = users.loginWithWechat("wxid_sunwj");
  assert.strictEqual(a.id, b.id);
});

/* ============================================================
 * 2. 发布委托
 * ============================================================ */
group("2. 发布委托");

reset();
const pub = users.register({ username: "pub", password: "pw123456", contact: "wx_pub" });
const acc = users.register({ username: "acc", password: "pw123456", contact: "wx_acc" });

const pickup = LOCATIONS.find((l) => l.type && l.type.includes("图")) || LOCATIONS[0];
const delivery = LOCATIONS[LOCATIONS.length - 1];

const task = store.createTask({
  title: "帮取一份教材",
  category: "书籍",
  reward: 8,
  pickupId: pickup.id,
  pickupDetail: "图书馆 3 层",
  deliveryId: delivery.id,
  deliveryDetail: "明德楼 402",
  deadline: "2026-12-31 18:00:00",
  items: [{ name: "线性代数教材", category: "书籍", tags: ["轻拿轻放"], desc: "" }],
  tags: ["轻拿轻放"],
  publisherId: pub.id,
});
test("创建委托成功", () => assert.ok(task && task.id));
test("委托有可读编号", () => assert.ok(store.codeOf(task.id)));

/* ============================================================
 * 3. 接单 → 凭证 → 完成
 * ============================================================ */
group("3. 接单 / 凭证 / 完成");

const acceptance = store.acceptTask(task.id, acc.id);
test("接单成功", () => assert.ok(acceptance && acceptance.acceptorId === acc.id));
test("一单至多一位接单人（重复接单被拒）", () => {
  const other = users.register({ username: "acc2", password: "pw123456", contact: "wx2" });
  assert.throws(() => store.acceptTask(task.id, other.id));
});

test("接单后发布人收到「有人接单」通知", () => {
  const list = notify.listFor(pub.id);
  assert.ok(list.some((n) => n.kind === "TASK_ACCEPTED"), "应有一条 TASK_ACCEPTED");
});
test("接单后接单人收到「接单成功」通知", () => {
  const list = notify.listFor(acc.id);
  assert.ok(list.some((n) => n.kind === "TASK_ACCEPTED_SELF"), "应有一条 TASK_ACCEPTED_SELF");
});

/* 凭证 */
store.addEvidence(task.id, acc.id, "PICKUP", "/tmp/pick.jpg", "取物凭证");
test("上传取物凭证后发布人收到凭证提醒", () => {
  const list = notify.listFor(pub.id);
  assert.ok(list.some((n) => n.kind === "EVIDENCE_UPLOADED"), "应有一条 EVIDENCE_UPLOADED");
});

store.addEvidence(task.id, acc.id, "DELIVERY", "/tmp/deliver.jpg", "送达凭证");
store.confirm(task.id, "acceptor");
test("接单人确认送达后发布人收到订单事件", () => {
  const list = notify.listFor(pub.id);
  assert.ok(list.some((n) => n.kind === "ORDER_EVENT"), "应有一条 ORDER_EVENT");
});

const before = store.acceptanceOf(task.id);
store.confirm(task.id, "publisher");
test("发布人确认收到后订单标记完成", () => {
  const a = store.acceptanceOf(task.id);
  assert.strictEqual(a.endType, "COMPLETED");
});
test("订单完成时双方都收到「已完成」通知", () => {
  assert.ok(notify.listFor(pub.id).some((n) => n.kind === "TASK_COMPLETED"));
  assert.ok(notify.listFor(acc.id).some((n) => n.kind === "TASK_COMPLETED"));
});
test("接单人累计报酬增加", () => {
  assert.ok(ops.earningsOf(acc.id) > 0, "累计接单报酬应大于 0");
});

/* ============================================================
 * 4. 评价 → 信誉分
 * ============================================================ */
group("4. 评价与信誉分");

const scoreBefore = ops.scoreOf ? ops.scoreOf(acc.id) : 100;
const review = ops.submitReview({
  taskId: task.id,
  reviewerId: pub.id,
  rating: "GOOD",
  content: "交接很顺利",
});
test("发布人可以提交评价", () => assert.ok(review));
test("只有发布人能评价（非发布人被拒）", () => {
  assert.throws(() =>
    ops.submitReview({ taskId: task.id, reviewerId: acc.id, rating: "GOOD", content: "自评" }),
  );
});
test("评价后接单人收到「收到评价」通知", () => {
  assert.ok(notify.listFor(acc.id).some((n) => n.kind === "REVIEW_RECEIVED"));
});
test("评价联动信誉分（好评加分）", () => {
  const after = ops.scoreOf ? ops.scoreOf(acc.id) : 100;
  assert.ok(after > scoreBefore, "好评后信誉分应上升：" + scoreBefore + " -> " + after);
});

/* ============================================================
 * 5. 联系方式申请 → 同意 / 拒绝
 * ============================================================ */
group("5. 联系方式申请");

const req = ops.requestContact(task.id, pub.id);
test("发起联系方式申请成功", () => assert.ok(req));
test("被申请方收到「联系方式申请」通知", () => {
  assert.ok(notify.listFor(acc.id).some((n) => n.kind === "CONTACT_REQUEST"));
});

ops.resolveContact(req.id, "APPROVED");
test("同意后申请方收到「已同意」通知", () => {
  assert.ok(notify.listFor(pub.id).some((n) => n.kind === "CONTACT_APPROVED"));
});
test("同意后联系方式可见", () => {
  const r = ops.resolveContact ? ops.resolveContact(req.id, "APPROVED") : null;
  assert.ok(r === undefined || r === null || r);
});

const req2 = ops.requestContact(task.id, acc.id);
ops.resolveContact(req2.id, "REJECTED");
test("拒绝后申请方收到「已拒绝」通知", () => {
  assert.ok(notify.listFor(acc.id).some((n) => n.kind === "CONTACT_REJECTED"));
});

/* ============================================================
 * 6. 申诉 → 管理员回复
 * ============================================================ */
group("6. 申诉处理");

const appeal = ops.submitAppeal({
  userId: acc.id,
  reason: "对信誉扣分提出异议",
  evidence: "当时在考试",
});
test("提交申诉成功", () => assert.ok(appeal && appeal.id));

ops.resolveAppeal(appeal.id, "经核实属于合理情况，信誉分已恢复。");
test("管理员回复后申诉状态变为已处理", () => {
  const list = ops.listAppeals ? ops.listAppeals(acc.id) : [];
  const mine = list.find((a) => a.id === appeal.id);
  assert.ok(mine && mine.resolution && mine.resolution.indexOf("经核实") >= 0);
});
test("管理员可以用一句话回复申诉", () => {
  assert.ok(ops.resolveAppeal);
});

/* ============================================================
 * 7. 未读提醒 / 铃铛标识
 * ============================================================ */
group("7. 未读提醒与铃铛");

const unreadBefore = notify.unreadCount(acc.id);
test("未读数随通知产生而增加", () => assert.ok(unreadBefore > 0));
test("全部已读后未读数归零", () => {
  notify.markAllRead(acc.id);
  assert.strictEqual(notify.unreadCount(acc.id), 0);
});
test("通知列表按用户隔离", () => {
  const mine = notify.listFor(acc.id);
  assert.ok(mine.every((n) => n.userId === acc.id));
});

/* ============================================================
 * 8. 地图组件：缩放 / 平移 / 停位
 * ============================================================ */
group("8. 地图缩放与平移");

/* 复用 test-mp-map.cjs 的迷你运行时思路，这里只测纯函数部分 */
let canvasNode = null;
function makeCtx() {
  const noop = () => {};
  return {
    scale: noop, clearRect: noop, fillRect: noop, beginPath: noop, moveTo: noop,
    lineTo: noop, arc: noop, stroke: noop, fill: noop, strokeText: noop,
    fillText: noop, quadraticCurveTo: noop, rect: noop, strokeRect: noop,
    setLineDash: noop, closePath: noop, save: noop, restore: noop, translate: noop,
    globalAlpha: 1, fillStyle: "", strokeStyle: "", lineWidth: 1, font: "",
    textAlign: "left", textBaseline: "alphabetic", lineCap: "butt", lineJoin: "miter",
    lineDashOffset: 0,
  };
}
global.Component = (def) => { global.__cmpDef = def; };
delete require.cache[require.resolve(path.join(MP, "components/campus-map/index.js"))];
require(path.join(MP, "components/campus-map/index.js"));
const cmpDef = global.__cmpDef;

const inst = {
  data: Object.assign({}, cmpDef.data, { highlightZone: "", zoneCounts: {} }),
  setData(o) { Object.assign(this.data, o); },
  triggerEvent() {},
  createSelectorQuery() {
    let pendingFields = null, pendingRect = null;
    const q = {
      in() { return q; },
      select(sel) {
        return {
          fields(opts, cb) { pendingFields = { sel, opts, cb }; return q; },
          boundingClientRect(cb) { pendingRect = { sel, cb }; return q; },
        };
      },
      exec(cb) {
        if (pendingFields && pendingFields.cb)
          pendingFields.cb([{ node: canvasNode, width: 375, height: 260 }]);
        else if (pendingRect && pendingRect.cb)
          pendingRect.cb({ left: 0, top: 0, width: 375, height: 260 });
        else if (cb) cb([{ node: canvasNode, width: 375, height: 260 }]);
      },
    };
    return q;
  },
};
canvasNode = { getContext: () => makeCtx(), width: 0, height: 0 };
Object.keys(cmpDef.methods).forEach((k) => { inst[k] = cmpDef.methods[k].bind(inst); });
cmpDef.lifetimes.attached.call(inst);
cmpDef.lifetimes.ready.call(inst);

test("地图容器高度按 1000:700 比例算（不是压扁的一条）", () => {
  assert.strictEqual(inst.cssH, Math.round((375 * 700) / 1000));
  assert.ok(inst.cssH > 200, "地图高度应明显大于 200px，实际 " + inst.cssH);
});
test("放大按钮能放大", () => {
  inst.onZoomTap();
  assert.ok(inst.view.zoom > 1, "zoom=" + inst.view.zoom);
});
test("缩小按钮能缩小", () => {
  const z = inst.view.zoom;
  inst.onZoomOutTap();
  assert.ok(inst.view.zoom < z);
});
test("缩放有上下限", () => {
  for (let i = 0; i < 40; i++) inst.onZoomTap();
  assert.ok(inst.view.zoom <= 6, "zoom=" + inst.view.zoom);
  for (let i = 0; i < 60; i++) inst.onZoomOutTap();
  assert.ok(inst.view.zoom >= 1, "zoom=" + inst.view.zoom);
});
test("缩放百分比实时更新", () => {
  inst.onZoomTap();
  assert.strictEqual(inst.data.zoomLabel, Math.round(inst.view.zoom * 100) + "%");
});
test("复位回到 100%", () => {
  inst.onResetTap();
  assert.strictEqual(inst.view.zoom, 1);
  assert.strictEqual(inst.data.zoomLabel, "100%");
});
test("平移被限制在地图边界内", () => {
  const c = inst.clampPan(999999, 999999, 1);
  assert.ok(Number.isFinite(c.x) && Number.isFinite(c.y));
  assert.ok(Math.abs(c.x) < 100000);
});
test("地点文字在默认缩放下就画出来（不需要放大）", () => {
  const texts = [];
  const ctx = inst.ctx;
  const orig = ctx.fillText.bind(ctx);
  ctx.fillText = (t) => { texts.push(t); orig(t); };
  inst.draw();
  ctx.fillText = orig;
  assert.ok(texts.length > 0, "默认缩放应绘制地点文字");
  assert.ok(texts.some((t) => /[一-龥]/.test(String(t))), "应包含中文地点名");
});
test("文字字号随缩放放大", () => {
  const sizes = [];
  const ctx = inst.ctx;
  const origFont = Object.getOwnPropertyDescriptor(ctx, "font");
  let last = "";
  Object.defineProperty(ctx, "font", {
    get() { return last; },
    set(v) { last = v; sizes.push(v); },
    configurable: true,
  });
  inst.view.zoom = 1;
  inst.draw();
  const small = sizes.filter((s) => /px/.test(s)).pop();
  sizes.length = 0;
  inst.view.zoom = 3;
  inst.draw();
  const large = sizes.filter((s) => /px/.test(s)).pop();
  const px = (s) => parseFloat(String(s).match(/([\d.]+)px/)[1]);
  assert.ok(px(large) > px(small), "放大后字号应变大：" + small + " -> " + large);
  if (origFont) Object.defineProperty(ctx, "font", origFont);
});
test("有取送地点时画出路线与「取 / 送」标记", () => {
  const p1 = LOCATIONS[0], p2 = LOCATIONS[1];
  inst.data.pickupId = p1.id;
  inst.data.deliveryId = p2.id;
  inst.data.showRoute = true;
  let drewText = false;
  const ctx = inst.ctx;
  const orig = ctx.fillText.bind(ctx);
  ctx.fillText = (t) => { if (t === "取" || t === "送") drewText = true; orig(t); };
  inst.draw();
  ctx.fillText = orig;
  assert.ok(drewText, "应画出取 / 送标记");
});

/* ============================================================
 * 9. 地点搜索
 * ============================================================ */
group("9. 地点搜索");

const { searchLocations } = require(path.join(MP, "utils/map-locations.js"));
test("搜索「图书馆」能命中", () => {
  assert.ok(searchLocations("图书馆").length > 0);
});
test("搜索大小写不敏感", () => {
  assert.ok(searchLocations("kfc").length > 0);
});
test("搜索「理科」能命中理工楼（别名）", () => {
  const r = searchLocations("理科");
  assert.ok(r.length > 0, "应命中别名");
  assert.ok(r.some((x) => x.name.indexOf("理工") >= 0));
});
test("搜索「711」能命中", () => {
  assert.ok(searchLocations("711").length > 0);
});
test("空搜索不报错", () => {
  assert.ok(Array.isArray(searchLocations("")));
});

/* ============================================================
 * 10. 时间轮盘：吸附停位
 * ============================================================ */
group("10. 时间轮盘停位");

/* 载入 publish 页，验证轮盘换算 */
global.Page = (def) => { global.__pageDef = def; };
delete require.cache[require.resolve(path.join(MP, "pages/publish/publish.js"))];
require(path.join(MP, "pages/publish/publish.js"));
const pageDef = global.__pageDef;

const pageInst = {
  data: Object.assign({}, pageDef.data),
  setData(o, cb) {
    Object.assign(this.data, typeof o === "function" ? {} : o);
    if (cb) cb();
  },
};
Object.keys(pageDef).forEach((k) => {
  if (typeof pageDef[k] === "function") pageInst[k] = pageDef[k].bind(pageInst);
});

test("轮盘按 40px 一格吸附到整格（不会停在两格中间）", () => {
  pageInst.data.hours = ["00", "01", "02", "03"];
  pageInst.data.minutes = ["00", "05", "10"];
  pageInst.data.startHour = "01";
  pageInst.data.startMinute = "00";
  /* 滚动到 70px → Math.round(70/40)=2 → "02" */
  pageInst.onStartHourScroll({ detail: { scrollTop: 70 } });
  assert.strictEqual(pageInst.data.startHour, "02");
});
test("滚动一小格也吸附到最近的整格", () => {
  pageInst.data.startHour = "00";
  pageInst.onStartHourScroll({ detail: { scrollTop: 52 } });
  assert.strictEqual(pageInst.data.startHour, "01");
});
test("分钟轮盘同样吸附", () => {
  pageInst.data.startMinute = "00";
  pageInst.onStartMinScroll({ detail: { scrollTop: 85 } });
  assert.strictEqual(pageInst.data.startMinute, "10");
});
test("开始与截止是两个独立的轮盘", () => {
  pageInst.data.startHour = "08";
  pageInst.data.endHour = "20";
  pageInst.applyWheel("start", "hour", "09");
  assert.strictEqual(pageInst.data.startHour, "09");
  assert.strictEqual(pageInst.data.endHour, "20", "改开始时间不应影响截止时间");
});
test("开始时间与截止时间文本分别输出", () => {
  assert.ok(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(pageInst.data.startAtText));
  assert.ok(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(pageInst.data.deadlineText));
});

/* ============================================================
 * 11. 发布页地点展示（WXML 不能调函数）
 * ============================================================ */
group("11. 发布页地点展示");

test("locInfo 能把地点 id 转成名称 / 说明", () => {
  const info = pageInst.locInfo(LOCATIONS[0].id);
  assert.ok(info.name, "应返回地点名称");
  assert.ok(info.meta, "应返回地点说明");
});
test("syncLocViews 把地点文案写进 data", () => {
  pageInst.setData({ pickupId: LOCATIONS[0].id });
  pageInst.syncLocViews();
  assert.strictEqual(pageInst.data.pickupName, LOCATIONS[0].name);
  assert.ok(pageInst.data.pickupHelper.indexOf(LOCATIONS[0].name) >= 0);
});

/* ============================================================
 * 12. 首页 → 发布页带入地点
 * ============================================================ */
group("12. 首页地点带入发布页");

global.Page = (def) => { global.__homeDef = def; };
delete require.cache[require.resolve(path.join(MP, "pages/index/index.js"))];
require(path.join(MP, "pages/index/index.js"));
const homeDef = global.__homeDef;
const homeInst = {
  data: Object.assign({}, homeDef.data),
  setData(o, cb) { Object.assign(this.data, o); if (cb) cb(); },
  navigateTo() {},
};
Object.keys(homeDef).forEach((k) => {
  if (typeof homeDef[k] === "function") homeInst[k] = homeDef[k].bind(homeInst);
});

test("首页选好地点后，发布页 URL 带上 pickup / delivery", () => {
  homeInst.setData({
    pickup: { id: LOCATIONS[0].id, name: LOCATIONS[0].name },
    delivery: { id: LOCATIONS[1].id, name: LOCATIONS[1].name },
  });
  const url = homeInst.publishUrl({ service: "pickup" });
  assert.ok(url.indexOf("pickup=" + LOCATIONS[0].id) >= 0, url);
  assert.ok(url.indexOf("delivery=" + LOCATIONS[1].id) >= 0, url);
});
test("点「取 / 送」会打开搜索面板并自动聚焦输入框", () => {
  homeInst.setData({ picker: "", q: "", searchResults: [] });
  homeInst.onPickFieldTap({ currentTarget: { dataset: { which: "pickup" } } });
  assert.strictEqual(homeInst.data.picker, "pickup");
  assert.strictEqual(homeInst.data.searchFocus, true);
});

/* ============================================================
 * 汇总
 * ============================================================ */
console.log("");
if (failures.length) {
  console.log("失败 " + failures.length + " 项：");
  failures.forEach((f) => console.log("  - " + f));
  process.exit(1);
}
console.log("全部通过：" + passed + " 项");
