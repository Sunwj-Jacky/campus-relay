/**
 * 端到端校验：注册 → 哈希 → 登录校验
 * 复用前端同一套 PBKDF2 参数与校验规则。
 */
const crypto = require("node:crypto");

const ALGO = "pbkdf2_sha256";
const ITERATIONS = 310000;

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const digest = crypto.pbkdf2Sync(password, salt, ITERATIONS, 32, "sha256");
  return `${ALGO}$${ITERATIONS}$${salt.toString("hex")}$${digest.toString("hex")}`;
}

function verifyPassword(password, stored) {
  const parts = stored.split("$");
  if (parts.length !== 4) return false;
  const [, iters, saltHex, digestHex] = parts;
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(digestHex, "hex");
  const actual = crypto.pbkdf2Sync(password, salt, parseInt(iters, 10), expected.length, "sha256");
  return crypto.timingSafeEqual(actual, expected);
}

function checkPasswordStrength(pwd) {
  if (pwd.length < 8) return { ok: false, msg: "密码至少 8 位" };
  if (!/[a-zA-Z]/.test(pwd)) return { ok: false, msg: "密码需包含字母" };
  if (!/\d/.test(pwd)) return { ok: false, msg: "密码需包含数字" };
  return { ok: true, msg: "强度合格" };
}

function checkStudentId(id) {
  if (!/^\d{10}$/.test(id))
    return { ok: false, msg: "学号应为 10 位数字，如 2024201578" };
  return { ok: true, msg: "格式正确" };
}

/* ---- 模拟注册 ---- */
function register({ name, studentId, password, confirmPassword }) {
  const n = name.trim();
  const id = studentId.trim().toUpperCase();
  if (!n) return { ok: false, error: "请输入用户名" };
  if (n.length > 20) return { ok: false, error: "姓名过长" };
  const idc = checkStudentId(id);
  if (!idc.ok) return { ok: false, error: idc.msg };
  if (password !== confirmPassword) return { ok: false, error: "两次输入的密码不一致" };
  const pc = checkPasswordStrength(password);
  if (!pc.ok) return { ok: false, error: pc.msg };
  return {
    ok: true,
    user: { id, name: n, role: "student" },
    passwordHash: hashPassword(password),
  };
}

let pass = 0;
let fail = 0;
function check(label, cond, extra = "") {
  if (cond) {
    pass++;
    console.log(`  PASS  ${label}`);
  } else {
    fail++;
    console.log(`  FAIL  ${label} ${extra}`);
  }
}

console.log("=== 注册校验 ===");
let r = register({
  name: "",
  studentId: "2024999999",
  password: "Abcd1234",
  confirmPassword: "Abcd1234",
});
check("空姓名被拒", !r.ok && r.error === "请输入用户名", r.error);

r = register({
  name: "测试",
  studentId: "X9999999",
  password: "Abcd1234",
  confirmPassword: "Abcd1234",
});
check("学号格式错误被拒", !r.ok && r.error.includes("学号格式"), r.error);

r = register({
  name: "测试",
  studentId: "2024999999",
  password: "Abcd1234",
  confirmPassword: "Abcd9999",
});
check("两次密码不一致被拒", !r.ok && r.error.includes("不一致"), r.error);

r = register({
  name: "测试",
  studentId: "2024999999",
  password: "short",
  confirmPassword: "short",
});
check("密码过短被拒", !r.ok && r.error.includes("8 位"), r.error);

r = register({
  name: "测试",
  studentId: "2024999999",
  password: "abcdefgh",
  confirmPassword: "abcdefgh",
});
check("纯字母密码被拒", !r.ok && r.error.includes("数字"), r.error);

r = register({
  name: "测试",
  studentId: "2024999999",
  password: "12345678",
  confirmPassword: "12345678",
});
check("纯数字密码被拒", !r.ok && r.error.includes("字母"), r.error);

r = register({
  name: "测试",
  studentId: "2024999999",
  password: "Abcd1234",
  confirmPassword: "Abcd1234",
});
check("合法注册通过", r.ok, JSON.stringify(r));

console.log("\n=== 哈希与校验 ===");
const h = r.passwordHash;
check("哈希前缀正确", h.startsWith("pbkdf2_sha256$310000$"), h.slice(0, 30));
check("哈希为 4 段", h.split("$").length === 4);
check("正确密码校验通过", verifyPassword("Abcd1234", h));
check("错误密码校验失败", !verifyPassword("Abcd12345", h));
check("空密码校验失败", !verifyPassword("", h));

const h2 = hashPassword("Abcd1234");
check("同密码两次哈希不同（随机盐）", h2 !== h);
check("不同盐仍能校验通过", verifyPassword("Abcd1234", h2));

console.log("\n=== 与数据库格式对齐 ===");
/* 对应 Python: hashlib.pbkdf2_hmac('sha256', b'Abcd1234', salt, 310000) */
const saltFixed = Buffer.from("00112233445566778899aabbccddeeff", "hex");
const digestFixed = crypto.pbkdf2Sync("Abcd1234", saltFixed, ITERATIONS, 32, "sha256");
const manual = `pbkdf2_sha256$${ITERATIONS}$${saltFixed.toString("hex")}$${digestFixed.toString("hex")}`;
check("手工构造的哈希可被校验", verifyPassword("Abcd1234", manual));
check("摘要长度为 32 字节", Buffer.from(digestFixed.toString("hex"), "hex").length === 32);

console.log(`\n通过 ${pass} 项，失败 ${fail} 项`);
process.exit(fail > 0 ? 1 : 0);
