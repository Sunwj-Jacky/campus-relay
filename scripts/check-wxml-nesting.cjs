/**
 * 检查 WXML 标签是否正确闭合（只看配对，不看合法性）
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../miniprogram");

const SELF_CLOSING = new Set(["image", "input", "icon", "progress", "slider", "switch", "navigator", "audio", "video", "camera", "live-player", "live-pusher", "import", "include", "wxs", "textarea"]);

function walk(dir, files) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, files);
    else if (e.name.endsWith(".wxml")) files.push(p);
  }
}

const files = [];
walk(ROOT, files);

let bad = 0;

files.forEach((f) => {
  const src = fs.readFileSync(f, "utf8");
  const stack = [];
  const re = /<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    const [, closing, name, attrs, selfClose] = m;
    if (closing) {
      const top = stack.pop();
      if (top !== name) {
        console.log(
          `✗ ${path.relative(ROOT, f)}: </${name}> 与 <${top || "无"}> 不匹配`,
        );
        bad++;
        return;
      }
    } else if (!selfClose && !SELF_CLOSING.has(name)) {
      stack.push(name);
    } else if (selfClose && SELF_CLOSING.has(name)) {
      /* 自闭合标签 */
    }
  }
  if (stack.length) {
    console.log(`✗ ${path.relative(ROOT, f)}: 未闭合 -> ${stack.join(", ")}`);
    bad++;
  }
});

if (bad) {
  console.log(`\n发现 ${bad} 处标签闭合问题`);
  process.exit(1);
} else {
  console.log(`✓ 所有 ${files.length} 个 WXML 标签闭合正确`);
}
