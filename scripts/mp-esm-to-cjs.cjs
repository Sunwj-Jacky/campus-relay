/**
 * 把小程序目录下的 ESM 语法转换为 CommonJS
 * ------------------------------------------------------------
 * 官方规范：微信小程序使用 CommonJS 模块（module.exports / require）
 * 依据：framework/app-service/module.md
 *
 * 用法：node scripts/mp-esm-to-cjs.cjs
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const MP = path.join(ROOT, "miniprogram");

/** 需要转换的目录 */
const DIRS = ["utils", "components", "pages", "custom-tab-bar"];

/** 由生成脚本产出的模块（生成器已直接输出 CommonJS，此处跳过） */
const GENERATED = ["map-geo.js", "map-locations.js", "map-zones.js", "policy.js"];

function convert(src) {
  const exported = [];
  let out = src;

  /* import { a, b } from "x" */
  out = out.replace(
    /import\s*\{([^}]+)\}\s*from\s*["']([^"']+)["'];?/g,
    (_m, names, mod) => {
      const list = names
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => {
          /* 支持 `a as b` */
          const parts = s.split(/\s+as\s+/);
          if (parts.length === 2) return parts[1].trim() + ": " + parts[0].trim();
          return s;
        });
      return 'const { ' + list.join(", ") + ' } = require("' + mod + '");';
    },
  );

  /* import * as X from "x" */
  out = out.replace(
    /import\s*\*\s*as\s+(\w+)\s+from\s*["']([^"']+)["'];?/g,
    (_m, name, mod) => 'const ' + name + ' = require("' + mod + '");',
  );

  /* import X from "x" */
  out = out.replace(
    /import\s+(\w+)\s+from\s*["']([^"']+)["'];?/g,
    (_m, name, mod) => 'const ' + name + ' = require("' + mod + '");',
  );

  /* export const / let / var / function / class */
  out = out.replace(/export\s+(const|let|var|function|class)\s+(\w+)/g, (_m, kind, name) => {
    exported.push(name);
    return kind + " " + name;
  });

  /* export { a, b } */
  out = out.replace(/export\s*\{([^}]+)\};?/g, (_m, names) => {
    names
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((n) => exported.push(n));
    return "";
  });

  /* export default */
  out = out.replace(/export\s+default\s+/g, "module.exports.default = ");

  /* 追加 exports */
  if (exported.length) {
    const uniq = Array.from(new Set(exported));
    out += "\n\nmodule.exports = {\n" + uniq.map((n) => "  " + n + ",").join("\n") + "\n};\n";
  }

  return out;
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
  const base = path.basename(f);
  if (GENERATED.indexOf(base) >= 0) return;

  const src = fs.readFileSync(f, "utf8");
  if (!/^\s*(import|export)\s/m.test(src)) return;

  fs.writeFileSync(f, convert(src), "utf8");
  changed++;
  console.log("转换", path.relative(ROOT, f));
});

console.log("");
console.log("共转换 " + changed + " 个文件");
console.log("生成类模块由生成脚本直接输出 CommonJS：" + GENERATED.join(", "));
