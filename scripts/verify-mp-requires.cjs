/**
 * 检查小程序里所有 require 路径是否指向真实存在的文件
 * ------------------------------------------------------------
 * 用法：node scripts/verify-mp-requires.cjs
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const MP = path.join(ROOT, "miniprogram");

const errs = [];

function walk(dir, files) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, files);
    else if (e.name.endsWith(".js")) files.push(p);
  }
}

const files = [];
walk(MP, files);

const re = /require\(\s*["']([^"']+)["']\s*\)/g;

files.forEach((f) => {
  const src = fs.readFileSync(f, "utf8");
  let m;
  while ((m = re.exec(src))) {
    const spec = m[1];
    if (!spec.startsWith(".")) continue;

    const base = path.resolve(path.dirname(f), spec);
    const candidates = [base, base + ".js", path.join(base, "index.js")];
    const ok = candidates.some((c) => fs.existsSync(c) && fs.statSync(c).isFile());
    if (!ok) {
      errs.push(
        path.relative(ROOT, f) + " → 找不到模块: " + spec,
      );
    }
  }
});

if (errs.length) {
  console.log("✗ 发现 " + errs.length + " 个失效引用：");
  errs.forEach((e) => console.log("  - " + e));
  process.exit(1);
} else {
  console.log("✓ 所有 require 路径有效（" + files.length + " 个文件）");
}
