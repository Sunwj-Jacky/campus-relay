/**
 * WXML 标签合法性检查
 * ------------------------------------------------------------
 * 小程序只认这些内置标签；写别的（如 <h3>、<div>）会被当成
 * 未注册的自定义组件，导致模拟器白屏。
 *
 * 用法：node scripts/check-wxml-tags.cjs
 */
const fs = require("fs");
const path = require("path");

const MP = path.join(__dirname, "..", "miniprogram");

/** 小程序内置标签 */
const BUILTIN = new Set([
  "view", "text", "image", "button", "input", "textarea", "label", "form",
  "scroll-view", "swiper", "swiper-item", "navigator", "rich-text", "icon",
  "progress", "slider", "switch", "picker", "picker-view", "picker-view-column",
  "radio", "radio-group", "checkbox", "checkbox-group", "video", "camera",
  "live-player", "live-pusher", "map", "canvas", "web-view", "ad", "official-account",
  "open-data", "block", "wxs", "slot", "navigation-bar", "cover-view", "cover-image",
  "movable-area", "movable-view", "match-media", "page-meta", "root-portal",
  "functional-page-navigator", "voip-room", "keyboard-accessory", "share-element",
  "swiper-item", "view", "text",
]);

/** 自定义组件（由 usingComponents 声明） */
function collectComponents(dir, acc) {
  acc = acc || [];
  fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) collectComponents(p, acc);
    else if (e.name.endsWith(".json")) {
      try {
        const j = JSON.parse(fs.readFileSync(p, "utf8"));
        Object.keys(j.usingComponents || {}).forEach((c) => acc.push(c));
      } catch (_) {}
    }
  });
  return acc;
}

const components = new Set(collectComponents(MP));

const errors = [];

function checkFile(f) {
  const wxml = fs.readFileSync(f, "utf8");
  /* 去掉注释 */
  const clean = wxml.replace(/<!--[\s\S]*?-->/g, "");
  const re = /<\/?([a-zA-Z][a-zA-Z0-9-]*)/g;
  let m;
  const seen = new Set();
  while ((m = re.exec(clean))) {
    const tag = m[1];
    if (seen.has(tag)) continue;
    seen.add(tag);
    if (BUILTIN.has(tag)) continue;
    if (components.has(tag)) continue;
    errors.push(
      path.relative(MP, f) + "  非法标签 <" + tag + ">（小程序不识别，会白屏）",
    );
  }
}

function walk(dir) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".wxml")) checkFile(p);
  });
}

walk(MP);

if (errors.length) {
  console.log("发现 " + errors.length + " 处非法标签：");
  errors.forEach((e) => console.log("  - " + e));
  process.exit(1);
} else {
  console.log("全部 WXML 标签合法");
}
