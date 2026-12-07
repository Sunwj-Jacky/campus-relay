/**
 * 把 next/font 缓存下来的 woff2 字体抽出来，改成项目内置的 @font-face。
 *
 * 背景：next/font/google 在构建时需要访问 fonts.googleapis.com，
 * 在国内网络环境下会失败，导致同学拿到项目后跑不起来。
 * 本脚本把已下载的字体文件落到 src/fonts/，
 * 并生成 fonts.css，之后 layout.tsx 直接引用本地字体，不再依赖网络。
 *
 * 用法：node scripts/extract-fonts.js
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
/* 字体文件放 public/ —— 由 Next.js 作为静态资源直接提供（/fonts/xxx.woff2） */
const OUT = path.join(ROOT, "public", "fonts");
/* 生成的 CSS 放 src/fonts/ —— 供 globals.css @import */
const CSS_OUT = path.join(ROOT, "src", "fonts");

/* next/font 的产物可能在 build 或 dev 目录，两处都扫 */
const CSS_DIRS = [
  path.join(ROOT, ".next", "static", "chunks"),
  path.join(ROOT, ".next", "dev", "static", "chunks"),
];
const MEDIA_DIRS = [
  path.join(ROOT, ".next", "static", "media"),
  path.join(ROOT, ".next", "dev", "static", "media"),
];

const faceRe = /@font-face\s*\{([^}]*)\}/g;
const faces = [];
const seen = new Set();

for (const cssDir of CSS_DIRS) {
  if (!fs.existsSync(cssDir)) continue;
  for (const name of fs.readdirSync(cssDir)) {
    if (!name.endsWith(".css")) continue;
    const css = fs.readFileSync(path.join(cssDir, name), "utf8");
    let m;
    while ((m = faceRe.exec(css)) !== null) {
      const body = m[1];
      const family = /font-family:\s*([^;]+);/.exec(body);
      const weight = /font-weight:\s*([^;]+);/.exec(body);
      const style = /font-style:\s*([^;]+);/.exec(body);
      const src = /url\(\.\.\/media\/([^)]+\.woff2)\)/.exec(body);
      const range = /unicode-range:\s*([^;]+);/.exec(body);
      const display = /font-display:\s*([^;]+);/.exec(body);
      if (!family || !src) continue;
      const key =
        family[1] + "|" + (weight ? weight[1] : "") + "|" + (style ? style[1] : "") + "|" + src[1];
      if (seen.has(key)) continue;
      seen.add(key);
      faces.push({
        family: family[1].trim(),
        weight: weight ? weight[1].trim() : "400",
        style: style ? style[1].trim() : "normal",
        display: display ? display[1].trim() : "swap",
        file: src[1],
        range: range ? range[1].trim() : null,
      });
    }
  }
}

if (faces.length === 0) {
  console.error("没找到 @font-face，请先跑一次 npm run build 或 npm run dev");
  process.exit(1);
}

/* 复制字体文件 */
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(CSS_OUT, { recursive: true });
let copied = 0;
let bytes = 0;
for (const f of faces) {
  let from = null;
  for (const dir of MEDIA_DIRS) {
    const p = path.join(dir, f.file);
    if (fs.existsSync(p)) {
      from = p;
      break;
    }
  }
  if (!from) continue;
  const to = path.join(OUT, f.file);
  if (!fs.existsSync(to)) {
    fs.copyFileSync(from, to);
    copied++;
    bytes += fs.statSync(to).size;
  }
}

/* 生成 fonts.css */
const lines = [
  "/* 自动生成 —— 请勿手工编辑。",
  "   字体文件来源：next/font/google（Noto Sans SC / Noto Serif SC / IBM Plex Mono）",
  "   已转为项目内置文件，构建时不再需要访问 Google Fonts。",
  "   重新生成：node scripts/extract-fonts.js */",
  "",
];

for (const f of faces) {
  lines.push("@font-face {");
  lines.push('  font-family: "' + f.family + '";');
  lines.push("  font-style: " + f.style + ";");
  lines.push("  font-weight: " + f.weight + ";");
  lines.push("  font-display: " + f.display + ";");
  lines.push('  src: url("/fonts/' + f.file + '") format("woff2");');
  if (f.range) lines.push("  unicode-range: " + f.range + ";");
  lines.push("}");
}

fs.writeFileSync(path.join(CSS_OUT, "fonts.css"), lines.join("\n") + "\n", "utf8");

console.log(
  "字体已本地化：" +
    faces.length +
    " 条 @font-face，复制 " +
    copied +
    " 个文件，共 " +
    (bytes / 1024 / 1024).toFixed(1) +
    " MB",
);
console.log("字体文件：public/fonts/");
console.log("样式文件：src/fonts/fonts.css");
