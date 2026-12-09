/**
 * 校验小程序工程的自洽性
 * ------------------------------------------------------------
 * 检查项：
 *   1. app.json 里声明的页面都存在（js/json/wxml/wxss 四件套）
 *   2. 页面里 usingComponents 引用的组件都存在
 *   3. WXML 里 bind* 绑定的方法在对应 JS 里都有定义
 *   4. 组件的 WXML 引用路径正确
 *   5. 主包体积不超过 2MB
 *
 * 用法：node scripts/verify-mp.cjs
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const MP = path.join(ROOT, "miniprogram");

const errs = [];
const warns = [];

function read(p) {
  try {
    return fs.readFileSync(p, "utf8");
  } catch (e) {
    return null;
  }
}

/* ---------- 1. 页面四件套 ---------- */
const appJson = JSON.parse(read(path.join(MP, "app.json")));
const pages = appJson.pages || [];

pages.forEach((p) => {
  ["js", "json", "wxml", "wxss"].forEach((ext) => {
    const f = path.join(MP, p + "." + ext);
    if (!fs.existsSync(f)) errs.push("缺少文件: " + p + "." + ext);
  });
});

/* 页面是否都在 app.json 里声明 */
const pagesDir = path.join(MP, "pages");
if (fs.existsSync(pagesDir)) {
  fs.readdirSync(pagesDir).forEach((dir) => {
    const rel = "pages/" + dir + "/" + dir;
    if (pages.indexOf(rel) < 0) warns.push("页面未在 app.json 声明: " + rel);
  });
}

/* ---------- 2 & 4. 组件引用 ---------- */
function checkUsingComponents(file) {
  const raw = read(file);
  if (!raw) return;
  let json;
  try {
    json = JSON.parse(raw);
  } catch (e) {
    errs.push("JSON 解析失败: " + path.relative(ROOT, file));
    return;
  }
  const using = json.usingComponents || {};
  Object.keys(using).forEach((name) => {
    const target = using[name];
    if (target.startsWith("/")) {
      const p = path.join(MP, target);
      if (!fs.existsSync(p + ".js")) errs.push("组件不存在: " + target + " （" + file + "）");
      if (!fs.existsSync(p + ".json")) errs.push("组件 json 不存在: " + target);
      if (!fs.existsSync(p + ".wxml")) errs.push("组件 wxml 不存在: " + target);
    }
  });
}

pages.forEach((p) => checkUsingComponents(path.join(MP, p + ".json")));
["components/privacy-gate/index.json", "components/campus-map/index.json", "custom-tab-bar/index.json"].forEach(
  (c) => checkUsingComponents(path.join(MP, c)),
);

/* ---------- 3. 事件绑定与处理函数对应 ---------- */
function checkHandlers(wxmlPath, jsPath) {
  const wxml = read(wxmlPath);
  const js = read(jsPath);
  if (!wxml || !js) return;

  const binds = new Set();
  const re = /\b(bind|catch|capture-bind|capture-catch):?[a-zA-Z]*\s*=\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(wxml))) {
    binds.add(m[2].replace(/^\{\{|\}\}$/g, "").trim());
  }
  /* wx:for 里的事件也是 bindtap 之类，上面已覆盖 */

  binds.forEach((h) => {
    if (!h) return;
    /* 处理函数定义：onXxx(...) {  或  onXxx: function */
    const has = new RegExp("\\b" + h + "\\s*(\\(|:)").test(js);
    if (!has) {
      errs.push(
        "事件未实现: " + h + " （" + path.relative(ROOT, wxmlPath) + "）",
      );
    }
  });
}

pages.forEach((p) => {
  checkHandlers(path.join(MP, p + ".wxml"), path.join(MP, p + ".js"));
});
checkHandlers(path.join(MP, "custom-tab-bar/index.wxml"), path.join(MP, "custom-tab-bar/index.js"));
checkHandlers(
  path.join(MP, "components/privacy-gate/index.wxml"),
  path.join(MP, "components/privacy-gate/index.js"),
);
checkHandlers(
  path.join(MP, "components/campus-map/index.wxml"),
  path.join(MP, "components/campus-map/index.js"),
);

/* ---------- 5. 包体积 ---------- */
function dirSize(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) total += dirSize(p);
    else total += fs.statSync(p).size;
  }
  return total;
}

const mpSize = dirSize(MP);
const MAIN_LIMIT = 2 * 1024 * 1024;

/* ---------- 输出 ---------- */
console.log("页面数:", pages.length);
console.log("小程序目录体积:", (mpSize / 1024).toFixed(1) + " KB");
console.log("主包限制:", (MAIN_LIMIT / 1024 / 1024).toFixed(1) + " MB");

if (mpSize > MAIN_LIMIT) {
  errs.push(
    "主包体积 " + (mpSize / 1024 / 1024).toFixed(2) + "MB 超过 2MB 限制",
  );
}

if (warns.length) {
  console.log("");
  console.log("提示 " + warns.length + " 条：");
  warns.forEach((w) => console.log("  - " + w));
}

if (errs.length) {
  console.log("");
  console.log("✗ 发现 " + errs.length + " 个问题：");
  errs.forEach((e) => console.log("  - " + e));
  process.exit(1);
} else {
  console.log("");
  console.log("✓ 工程自洽性检查通过");
}
