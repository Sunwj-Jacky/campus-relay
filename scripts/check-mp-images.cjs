/**
 * 检查 WXML 里引用的所有图片是否存在
 * 用法：node scripts/check-mp-images.cjs
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../miniprogram");

function walk(dir, files) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, files);
    else if (e.name.endsWith(".wxml")) files.push(p);
  }
}

const files = [];
walk(ROOT, files);

const missing = new Set();
const dynamic = [];

files.forEach((f) => {
  const src = fs.readFileSync(f, "utf8");
  const re = /src="([^"]+)"/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    const p = m[1];
    if (!p.startsWith("/")) continue;
    if (p.includes("{{")) {
      dynamic.push({ file: path.relative(ROOT, f), path: p });
      continue;
    }
    const abs = path.join(ROOT, p.replace(/^\//, ""));
    if (!fs.existsSync(abs)) {
      missing.add(`${p}   ← ${path.relative(ROOT, f)}`);
    }
  }
});

if (dynamic.length) {
  console.log("动态拼接的图片路径（需要人工确认是否有对应文件）：");
  [...new Set(dynamic.map((d) => d.path))].forEach((d) => console.log("  · " + d));
  console.log("");
}

if (missing.size) {
  console.log("✗ 以下图片缺失：");
  [...missing].sort().forEach((m) => console.log("  " + m));
  process.exit(1);
}

console.log("✓ WXML 引用的图片全部存在");
