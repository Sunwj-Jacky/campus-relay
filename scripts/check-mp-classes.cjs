/**
 * 检查 WXML 里用到的 class 是否在对应的 WXSS（或 app.wxss）里有定义。
 * ------------------------------------------------------------
 * 小程序没有 Tailwind，网页端搬过来的工具类名如果没有对应样式，
 * 就会静默失效（布局塌掉、按钮不居中、被遮挡）。
 * 这个脚本把「用了但没定义」的 class 全部列出来，方便补齐。
 *
 * 用法：node scripts/check-mp-classes.cjs
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const MP = path.join(ROOT, "miniprogram");

/** 递归收集所有 .wxml / .wxss 文件 */
function walk(dir, ext, out) {
  const list = out || [];
  for (const name of fs.readdirSync(dir)) {
    if (name === "node_modules" || name === "miniprogram_npm")
      continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory())
      walk(full, ext, list);
    else if (name.endsWith(ext))
      list.push(full);
  }
  return list;
}

/** 从样式文本里抽出所有 class 名 */
function classesIn(text) {
  const set = new Set();
  const re = /\.(-?[_a-zA-Z][\w-]*)/g;
  let m;
  while ((m = re.exec(text))) set.add(m[1]);
  return set;
}

/** 从 WXML 里抽出 class="..." 里用到的名字 */
function usedIn(wxml) {
  const set = new Set();
  const re = /class\s*=\s*"([^"]*)"/g;
  let m;
  while ((m = re.exec(wxml))) {
    /* 去掉 {{...}} 里的表达式，但记下「前缀+表达式」这种动态类名，
       例如 msg-icon-{{item.tone}} —— 它会展开成 msg-icon-red / msg-icon-green。
       这里把动态部分留成一个带 - 的前缀，交给后面按前缀匹配。 */
    const cleaned = m[1].replace(/\{\{[^}]*\}\}/g, " ");
    cleaned.split(/\s+/).forEach((c) => {
      if (c) set.add(c);
    });
    /* 动态类名：class="a b-{{x}}" → 记成 "b-" */
    const dyn = /([A-Za-z0-9_-]+)-\{\{[^}]*\}\}/g;
    let d;
    while ((d = dyn.exec(m[1]))) set.add(d[1] + "-");
  }
  return set;
}

/** 判断某个用到的类名是否被样式表覆盖（支持 "前缀-" 形式的动态类） */
function isCovered(name, localClasses, globalClasses) {
  if (localClasses.has(name) || globalClasses.has(name))
    return true;
  /* 动态类：msg-icon- → 只要样式表里有 msg-icon-red 之类就算覆盖 */
  if (name.endsWith("-")) {
    const prefix = name;
    for (const set of [localClasses, globalClasses]) {
      for (const c of set) {
        if (c.startsWith(prefix) && c.length > prefix.length)
          return true;
      }
    }
  }
  return false;
}

const appWxss = fs.readFileSync(path.join(MP, "app.wxss"), "utf8");
const globalClasses = classesIn(appWxss);

const wxmlFiles = walk(MP, ".wxml");
let problems = 0;

for (const wxmlPath of wxmlFiles) {
  const rel = path.relative(MP, wxmlPath);
  const dir = path.dirname(wxmlPath);
  const wxssPath = path.join(dir, path.basename(wxmlPath, ".wxml") + ".wxss");
  const localClasses = fs.existsSync(wxssPath)
    ? classesIn(fs.readFileSync(wxssPath, "utf8"))
    : new Set();

  const used = [...usedIn(fs.readFileSync(wxmlPath, "utf8"))];
  const missing = used.filter(
    (c) => !isCovered(c, localClasses, globalClasses),
  );
  if (missing.length) {
    problems += missing.length;
    console.log("x " + rel);
    console.log("    未定义的 class: " + missing.join(", "));
  }
}

if (problems) {
  console.error("\n共 " + problems + " 个 class 没有对应样式，需要补齐");
  process.exit(1);
}
console.log("OK WXML 用到的 class 都有对应样式");
