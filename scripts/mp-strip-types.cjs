/**
 * 去除小程序 JS 文件里的 TypeScript 类型标注
 * ------------------------------------------------------------
 * 微信开发者工具只对 .ts 文件提供 TypeScript 支持，
 * .js 文件必须是纯 JavaScript。本脚本用 TypeScript 编译器
 * 把 .js 里的类型标注剥离掉（不改变运行时逻辑）。
 *
 * 用法：node scripts/mp-strip-types.cjs
 */

const fs = require("fs");
const path = require("path");
const ts = require("typescript");

const ROOT = path.resolve(__dirname, "..");
const MP = path.join(ROOT, "miniprogram");
const DIRS = ["utils", "components", "pages", "custom-tab-bar"];

/** 编译选项：只剥离类型，保留 CommonJS 与 ES2017 运行时 */
const OPTIONS = {
  target: ts.ScriptTarget.ES2017,
  module: ts.ModuleKind.CommonJS,
  removeComments: false,
  allowJs: true,
};

function strip(src, fileName) {
  const out = ts.transpileModule(src, {
    compilerOptions: OPTIONS,
    fileName: fileName,
    reportDiagnostics: false,
  });
  return out.outputText;
}

function walk(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, files);
    else if (entry.isFile() && entry.name.endsWith(".js")) files.push(p);
  }
}

const files = [];
DIRS.forEach((d) => {
  const dir = path.join(MP, d);
  if (fs.existsSync(dir)) walk(dir, files);
});

let changed = 0;
files.forEach((f) => {
  const src = fs.readFileSync(f, "utf8");
  const out = strip(src, f);
  if (out !== src) {
    fs.writeFileSync(f, out, "utf8");
    changed++;
    console.log("剥离", path.relative(ROOT, f));
  }
});

console.log("");
console.log("共处理 " + changed + " 个文件");
