/**
 * 消息提醒触发测试 —— 验证 15 种通知都能真正产生
 * ------------------------------------------------------------
 * 用法：node scripts/test-mp-notify.cjs
 *
 * 用 wx.storage 桩跑通完整业务链路，逐项断言：
 *   · 订单全生命周期 7 种（TASK_ACCEPTED / TASK_ACCEPTED_SELF /
 *     ORDER_EVENT / EVIDENCE_UPLOADED / TASK_COMPLETED /
 *     ACCEPTANCE_RELEASED / TASK_CANCELLED）
 *   · 截止与超时 2 种（DEADLINE_NEAR / TASK_TIMEOUT）
 *   · 信誉分（CREDIT_CHANGED）与评价（REVIEW_RECEIVED）
 *   · 联系方式 3 种（CONTACT_REQUEST / APPROVED / REJECTED）
 *   · 申诉回复（APPEAL_DECIDED）
 * 另外验证「提醒设置」开关能阻止对应分类产生新通知。
 */

const path = require("path");
const MP = path.resolve(__dirname, "..", "miniprogram");

/* ---------- wx.storage 桩 ---------- */
const mem = {};
global.wx = {
  setStorageSync: (k, v) => {
    mem[k] = v;
  },
  getStorageSync: (k) => (k in mem ? mem[k] : ""),
  removeStorageSync: (k) => {
    delete mem[k];
  },
  clearStorageSync: () => {
    Object.keys(mem).forEach((k) => delete mem[k]);
  },
  getStorageInfoSync: () => ({ keys: Object.keys(mem), currentSize: 0, limitSize: 10240 }),
  showToast: () => {},
  showModal: () => {},
};

const notify = require(path.join(MP, "utils/notifications.js"));
const store = require(path.join(MP, "utils/store.js"));
const ops = require(path.join(MP, "utils/store-ops.js"));

const A = "2024000011"; // 发布人
const B = "2024000012"; // 接单人
const ADMIN = "2024000501";
const profiles = {
  [A]: { id: A, name: "发布人甲" },
  [B]: { id: B, name: "接单人乙" },
  [ADMIN]: { id: ADMIN, name: "管理员" },
};

const ALL_KINDS = [
  "TASK_ACCEPTED",
  "TASK_ACCEPTED_SELF",
  "ORDER_EVENT",
  "EVIDENCE_UPLOADED",
  "TASK_COMPLETED",
  "ACCEPTANCE_RELEASED",
  "TASK_CANCELLED",
  "DEADLINE_NEAR",
  "TASK_TIMEOUT",
  "CREDIT_CHANGED",
  "REVIEW_RECEIVED",
  "CONTACT_REQUEST",
  "CONTACT_APPROVED",
  "CONTACT_REJECTED",
  "APPEAL_DECIDED",
];

let pass = 0;
const errs = [];
function check(name, cond, extra = "") {
  if (cond) {
    pass++;
  } else {
    errs.push(`${name}${extra ? "  " + extra : ""}`);
  }
}

function kindsOf(userId) {
  return new Set(notify.listFor(userId).map((n) => n.kind));
}

function makeTask(title, deadline) {
  return store.createTask({
    title,
    category: "书籍",
    reward: 10,
    pickupId: 1,
    deliveryId: 2,
    deadline: deadline || "2099-12-31 23:59:59",
    publisherId: A,
  });
}

function nearDeadline() {
  const d = new Date(Date.now() + 10 * 60 * 1000);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(
    d.getHours(),
  )}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function pastDeadline() {
  const d = new Date(Date.now() - 60 * 1000);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(
    d.getHours(),
  )}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

async function main() {
  const tick = () => new Promise((r) => setTimeout(r, 20));

  /* ===== 1. 订单全生命周期 ===== */
  const t1 = makeTask("第一单");
  store.acceptTask(t1.id, B, profiles);
  store.uploadEvidence(t1.id, "PICKUP", null, profiles);
  store.confirmDelivery(t1.id, "acceptor", profiles);
  store.confirmDelivery(t1.id, "publisher", profiles);
  ops.submitReview(
    { taskId: t1.id, reviewerId: A, rating: "GOOD", content: "很顺利" },
    profiles,
  );

  const aKinds = kindsOf(A);
  const bKinds = kindsOf(B);
  check("TASK_ACCEPTED（发布人收到）", aKinds.has("TASK_ACCEPTED"));
  check("TASK_ACCEPTED_SELF（接单人收到）", bKinds.has("TASK_ACCEPTED_SELF"));
  check("EVIDENCE_UPLOADED（发布人收到）", aKinds.has("EVIDENCE_UPLOADED"));
  check("ORDER_EVENT（双方都收到）", aKinds.has("ORDER_EVENT") && bKinds.has("ORDER_EVENT"));
  check("TASK_COMPLETED（双方都收到）", aKinds.has("TASK_COMPLETED") && bKinds.has("TASK_COMPLETED"));
  check("REVIEW_RECEIVED（接单人收到）", bKinds.has("REVIEW_RECEIVED"));
  check("CREDIT_CHANGED（接单人收到）", bKinds.has("CREDIT_CHANGED"));

  /* ===== 2. 联系方式：申请 / 同意 / 拒绝 ===== */
  const req1 = ops.requestContact(t1.id, A, B, "请加我", profiles);
  check("CONTACT_REQUEST（被申请人收到）", kindsOf(B).has("CONTACT_REQUEST"));
  ops.resolveContactRequest(req1.request.id, "APPROVED", B, profiles);
  check("CONTACT_APPROVED（申请人收到）", kindsOf(A).has("CONTACT_APPROVED"));

  const t2 = makeTask("第二单");
  const req2 = ops.requestContact(t2.id, A, B, "再试一次", profiles);
  ops.resolveContactRequest(req2.request.id, "REJECTED", B, profiles);
  check("CONTACT_REJECTED（申请人收到）", kindsOf(A).has("CONTACT_REJECTED"));

  /* ===== 3. 申诉回复 ===== */
  const appeal = ops.submitAppeal({ appellantId: B, taskId: t1.id, reason: "测试申诉" });
  ops.decideAppeal(appeal.id, "REJECTED", "维持原判", ADMIN, profiles);
  check("APPEAL_DECIDED（申诉人收到）", kindsOf(B).has("APPEAL_DECIDED"));

  /* ===== 4. 截止临近 ===== */
  const t3 = makeTask("临近截止", nearDeadline());
  store.acceptTask(t3.id, B, profiles);
  store.writeState(ops.checkDeadlineWarnings(store.readState()));
  await tick();
  check("DEADLINE_NEAR（双方都收到）", kindsOf(A).has("DEADLINE_NEAR") && kindsOf(B).has("DEADLINE_NEAR"));

  /* ===== 5. 超时未完成 ===== */
  const t4 = makeTask("会超时", "2099-12-31 23:59:59");
  store.acceptTask(t4.id, B, profiles);
  const st = store.readState();
  st.tasks[String(t4.id)].deadline = pastDeadline();
  store.writeState(st);
  store.writeState(ops.processTimeouts(store.readState()));
  await tick();
  check("TASK_TIMEOUT（双方都收到）", kindsOf(A).has("TASK_TIMEOUT") && kindsOf(B).has("TASK_TIMEOUT"));

  /* ===== 6. 接单被取消 / 委托被取消 ===== */
  const t5 = makeTask("发布人释放");
  store.acceptTask(t5.id, B, profiles);
  store.releaseAcceptor(t5.id, A, profiles);
  check("ACCEPTANCE_RELEASED（接单人收到）", kindsOf(B).has("ACCEPTANCE_RELEASED"));

  const t6 = makeTask("发布人取消");
  store.acceptTask(t6.id, B, profiles);
  store.cancelTask(t6.id, A, profiles);
  check("TASK_CANCELLED（接单人收到）", kindsOf(B).has("TASK_CANCELLED"));

  /* 接单人主动退出也发 ACCEPTANCE_RELEASED（发布人收到），已覆盖 */

  /* ===== 7. 管理员手动调整信誉分 ===== */
  ops.adjustCredit(B, 3, "测试加分", ADMIN, profiles);
  check("CREDIT_CHANGED（管理员调整后仍能触发）", kindsOf(B).has("CREDIT_CHANGED"));

  /* ===== 8. 汇总：15 种全部出现 ===== */
  const seen = new Set([...kindsOf(A), ...kindsOf(B)]);
  const missing = ALL_KINDS.filter((k) => !seen.has(k));
  check(`15 种通知全部触发（实际 ${seen.size} 种）`, missing.length === 0, `缺少: ${missing.join(", ")}`);

  /* ===== 9. 提醒设置：关闭某分类后不再产生新通知 ===== */
  notify.setCategory("REVIEW", false);
  const t7 = makeTask("设置测试");
  store.acceptTask(t7.id, B, profiles);
  store.uploadEvidence(t7.id, "PICKUP", null, profiles);
  store.confirmDelivery(t7.id, "acceptor", profiles);
  store.confirmDelivery(t7.id, "publisher", profiles);
  ops.submitReview(
    { taskId: t7.id, reviewerId: A, rating: "GOOD", content: "评价测试" },
    profiles,
  );
  const after = notify.listFor(B).filter((n) => n.taskId === t7.id).map((n) => n.kind);
  check("关闭「评价」分类后不再产生 REVIEW_RECEIVED", !after.includes("REVIEW_RECEIVED"));
  /* 其他分类不受影响：订单完成与信誉分照常提醒 */
  check("关闭评价不影响订单完成通知", after.includes("TASK_COMPLETED"));
  check("关闭评价不影响信誉分通知", after.includes("CREDIT_CHANGED"));
  notify.setCategory("REVIEW", true);

  /* ===== 输出 ===== */
  if (errs.length) {
    console.error(`✗ ${errs.length} 项失败，${pass} 项通过`);
    errs.forEach((e) => console.error("  - " + e));
    process.exit(1);
  }
  console.log(`✓ 消息提醒触发测试全部通过（${pass} 项断言，覆盖 ${seen.size}/15 种通知）`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
