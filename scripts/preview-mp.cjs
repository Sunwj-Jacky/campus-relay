/**
 * 小程序页面静态预览器
 * ------------------------------------------------------------
 * 把 WXML + WXSS 渲染成一份可在浏览器里打开的 HTML，
 * 用来在真机 / 开发者工具之外肉眼检查排版。
 *
 * 支持的语法子集（够本项目用）：
 *   <view> <text> <image> <button> <input> <textarea> <scroll-view>
 *   <block> 与自定义组件（渲染成占位块）
 *   {{ }} 插值  wx:if  wx:for  class="{{ }}"  style="{{ }}"
 *
 * 用法：
 *   node scripts/preview-mp.cjs                 # 生成 shots/mp-preview/index.html
 *   node scripts/preview-mp.cjs index orders    # 只生成指定页面
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const MP = path.join(ROOT, "miniprogram");
const OUT = path.join(ROOT, "shots", "mp-preview");

const NATIVE = ["view", "text", "button", "scroll-view", "label", "form", "navigator"];

/* ---------------- 解析 ---------------- */

function tokenize(src) {
  const tokens = [];
  /* WXML 注释在微信里不会渲染，这里必须先剥掉，
     否则 <!-- ... --> 会变成可见文字，把布局撑坏。 */
  src = src.replace(/<!--[\s\S]*?-->/g, "");
  const re = /<(\/)?([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/)?>/g;
  let last = 0;
  let m;
  while ((m = re.exec(src)) !== null) {
    if (m.index > last) tokens.push({ type: "text", value: src.slice(last, m.index) });
    tokens.push({
      type: m[1] ? "close" : "open",
      name: m[2],
      attrs: parseAttrs(m[3] || ""),
      selfClose: !!m[4],
    });
    last = m.index + m[0].length;
  }
  if (last < src.length) tokens.push({ type: "text", value: src.slice(last) });
  return tokens;
}

function parseAttrs(s) {
  const attrs = {};
  const re = /([\w:-]+)(?:=(?:"([^"]*)"|'([^']*)'))?/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    attrs[m[1]] = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : "";
  }
  return attrs;
}

/* ---------------- 求值 ---------------- */

function evalExpr(expr, data) {
  return String(expr).replace(/{{([\s\S]*?)}}/g, (_, code) => {
    try {
      const v = new Function("d", `with(d){return (${code})}`)(data);
      if (v === undefined || v === null) return "";
      if (typeof v === "object") return JSON.stringify(v);
      return String(v);
    } catch (e) {
      return "";
    }
  });
}

function evalCond(raw, data) {
  const code = String(raw).replace(/{{([\s\S]*?)}}/g, "$1").trim();
  try {
    return !!new Function("d", `with(d){return (${code})}`)(data);
  } catch (e) {
    return false;
  }
}

function evalList(raw, data) {
  const code = String(raw).replace(/{{([\s\S]*?)}}/g, "$1").trim();
  try {
    const v = new Function("d", `with(d){return (${code})}`)(data);
    return Array.isArray(v) ? v : null;
  } catch (e) {
    return null;
  }
}

/* ---------------- 渲染 ---------------- */

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * 把带 {{}} 的图片路径展开成所有可能取值。
 * 只会处理最常见的三元表达式 a ? b : c 和字符串拼接。
 */
function resolveDynamicImage(raw, data) {
  const cands = new Set();
  const src = String(raw);

  /* 1) 整体能求值出来（没有动态段） */
  const direct = evalExpr(src, data);
  if (direct && !/\{\{/.test(direct)) cands.add(direct);

  /* 2) 把每个 {{...}} 里的三元表达式两个分支都试一遍 */
  let cur = src;
  const re = /{{([^{}]*?)}}/g;
  let m;
  const parts = [];
  let last = 0;
  while ((m = re.exec(src)) !== null) {
    parts.push({ literal: src.slice(last, m.index), expr: m[1] });
    last = m.index + m[0].length;
  }
  parts.push({ literal: src.slice(last), expr: null });

  /* 收集所有 {{}} 里出现过的字符串字面量，作为候选分支 */
  const branches = [];
  parts.forEach((p) => {
    if (!p.expr) return;
    const lit = p.expr.match(/'([^']*)'|"([^"]*)"/g) || [];
    lit.forEach((l) => {
      const v = l.slice(1, -1);
      if (v && branches.indexOf(v) < 0) branches.push(v);
    });
  });

  if (!branches.length) {
    cands.add(src.replace(/\{\{[^{}]*?\}\}/g, ""));
    return [...cands];
  }

  /* 逐个分支组合尝试（分支数一般很少） */
  const combos = [];
  const walkCombo = (i, acc) => {
    if (i >= parts.length) {
      combos.push(acc);
      return;
    }
    if (!parts[i].expr) {
      walkCombo(i + 1, acc + parts[i].literal);
      return;
    }
    const lit = parts[i].expr.match(/'([^']*)'|"([^"]*)"/g) || [];
    lit.forEach((l) => {
      const v = l.slice(1, -1);
      walkCombo(i + 1, acc + parts[i].literal + v + "}}");
    });
    if (!lit.length) walkCombo(i + 1, acc + parts[i].literal + "}}");
  };
  walkCombo(0, "");
  combos.forEach((c) => cands.add(c));

  return [...cands];
}

/**
 * 渲染一段 token 序列。
 * @param tokens  当前层级的 token（不含外层）
 * @param i      {value} —— 返回后指向「本层最后一个 token 的下一个」
 */
function renderLevel(tokens, i, data, out) {
  /* 条件链状态：支持 wx:if / wx:elif / wx:else */
  let lastCond = null;

  while (i < tokens.length) {
    const t = tokens[i];

    if (t.type === "text") {
      const txt = evalExpr(t.value, data);
      if (txt.trim()) {
        out.push(escapeHtml(txt));
        lastCond = null;
      }
      i++;
      continue;
    }
    if (t.type === "close") {
      /* 由调用方（元素渲染）负责配对，这里遇到孤立的闭合标签就跳过 */
      i++;
      continue;
    }

    /* ---- open ---- */
    const node = t;

    /* wx:if / wx:elif / wx:else */
    if (node.attrs["wx:if"] !== undefined) {
      const cond = evalCond(node.attrs["wx:if"], data);
      lastCond = cond;
      if (!cond) {
        i = skipElement(tokens, i);
        continue;
      }
    } else if (node.attrs["wx:elif"] !== undefined) {
      if (lastCond === true) {
        i = skipElement(tokens, i);
        continue;
      }
      const cond = evalCond(node.attrs["wx:elif"], data);
      lastCond = cond;
      if (!cond) {
        i = skipElement(tokens, i);
        continue;
      }
    } else if (node.attrs["wx:else"] !== undefined) {
      if (lastCond === true) {
        i = skipElement(tokens, i);
        continue;
      }
      lastCond = true;
    } else {
      lastCond = null;
    }

    /* wx:for */
    const forRaw = node.attrs["wx:for"];
    if (forRaw !== undefined) {
      const list = evalList(forRaw, data);
      if (list) {
        const itemName = node.attrs["wx:for-item"] || "item";
        const idxName = node.attrs["wx:for-index"] || "index";
        const keyName = node.attrs["wx:key"] || "id";
        const end = elementEnd(tokens, i);
        const inner = tokens.slice(i + 1, end);
        /* wx:for 作用在元素本身 —— 每个元素都要带自己的标签与 class，
           不能只渲染子节点（否则分段按钮 / 卡片会塌成一行纯文字）。 */
        const tag = node.name;
        list.forEach((item, idx) => {
          const d = Object.assign({}, data);
          d[itemName] = item;
          d[idxName] = idx;
          d[keyName] = item && item[keyName] !== undefined ? item[keyName] : idx;
          const cls = evalExpr(node.attrs.class || "", d);
          const sty = evalExpr(node.attrs.style || "", d);
          const clsAttr = cls ? ` class="${escapeHtml(cls)}"` : "";
          const styAttr = sty ? ` style="${escapeHtml(sty)}"` : "";
          const sub = [];
          renderLevel(inner, 0, d, sub);
          if (tag === "image") {
            out.push(`<img${clsAttr}${styAttr} alt="">`);
            out.push(sub.join(""));
            out.push("</img>");
          } else if (NATIVE.includes(tag)) {
            out.push(`<${tag}${clsAttr}${styAttr}>`);
            out.push(sub.join(""));
            out.push(`</${tag}>`);
          } else {
            out.push(`<div${clsAttr}${styAttr}>`);
            out.push(sub.join(""));
            out.push("</div>");
          }
        });
        i = end + 1;
        continue;
      }
    }

    /* 找元素结束位置 */
    const end = elementEnd(tokens, i);
    const inner = tokens.slice(i + 1, end);
    const tag = node.name;
    const cls = evalExpr(node.attrs.class || "", data);
    const sty = evalExpr(node.attrs.style || "", data);
    const clsAttr = cls ? ` class="${escapeHtml(cls)}"` : "";
    const styAttr = sty ? ` style="${escapeHtml(sty)}"` : "";

    if (tag === "image") {
      const s2 = evalExpr(node.attrs.src || "", data);
      /* 动态路径（如 filter-{{hasFilter ? 'red' : 'gray'}}.png）：
         预览器无法对图片路径做条件分支，
         这里把所有分支都取出来，依次尝试，找到存在的那个就用。 */
      let real = s2;
      if (/\{\{/.test(s2)) {
        real = "";
        for (const cand of resolveDynamicImage(node.attrs.src, data)) {
          const abs = path.join(MP, cand.replace(/^\//, ""));
          if (fs.existsSync(abs)) {
            real = cand;
            break;
          }
        }
      }
      if (real) {
        out.push(`<img${clsAttr}${styAttr} src="${escapeHtml(real)}" alt="">`);
      } else {
        out.push(
          `<span${clsAttr}${styAttr} data-missing="1" style="display:inline-flex;align-items:center;justify-content:center;background:#eee;color:#999;font-size:9px;border-radius:3px">图标</span>`,
        );
      }
    } else if (tag === "input") {
      const ph = evalExpr(node.attrs.placeholder || "", data);
      const val = evalExpr(node.attrs.value || "", data);
      out.push(
        `<input${clsAttr}${styAttr} placeholder="${escapeHtml(ph)}" value="${escapeHtml(val)}" readonly>`,
      );
    } else if (tag === "textarea") {
      const ph = evalExpr(node.attrs.placeholder || "", data);
      out.push(`<textarea${clsAttr}${styAttr} placeholder="${escapeHtml(ph)}" readonly></textarea>`);
    } else if (tag === "block") {
      const sub = [];
      renderLevel(inner, 0, data, sub);
      out.push(sub.join(""));
    } else if (NATIVE.includes(tag)) {
      out.push(`<${tag}${clsAttr}${styAttr}>`);
      const sub = [];
      renderLevel(inner, 0, data, sub);
      out.push(sub.join(""));
      out.push(`</${tag}>`);
    } else {
      /* 自定义组件：渲染成占位块 */
      out.push(`<div${clsAttr}${styAttr} data-component="${tag}">`);
      const sub = [];
      renderLevel(inner, 0, data, sub);
      out.push(sub.join(""));
      out.push("</div>");
    }

    i = end + 1;
  }
  return i;
}

/** 元素闭合 token 的下标（自闭合返回自身） */
function elementEnd(tokens, i) {
  const node = tokens[i];
  if (node.selfClose) return i;
  let depth = 0;
  for (let j = i + 1; j < tokens.length; j++) {
    const t = tokens[j];
    if (t.type === "open" && t.name === node.name && !t.selfClose) depth++;
    else if (t.type === "close" && t.name === node.name) {
      if (depth === 0) return j;
      depth--;
    }
  }
  return tokens.length - 1;
}

/** 跳过整个元素（wx:if 为假时用） */
function skipElement(tokens, i) {
  return elementEnd(tokens, i) + 1;
}

/* ---------------- 页面数据 ---------------- */

/**
 * 收集小程序 utils 目录下的所有模块，按名字索引。
 * 预览器不执行页面 onLoad，data: 里引用的模块常量
 * （policy.HOME_RULES、modes.SERVICE_MODES…）必须能取到，
 * 否则整块 data 求值抛错、页面预览会退化成空数据。
 */
const UTIL_MODULES = (() => {
  const dir = path.join(MP, "utils");
  const map = {};
  if (!fs.existsSync(dir)) return map;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith(".js")) continue;
    const name = f.replace(/\.js$/, "");
    try {
      map[name] = require(path.join(dir, f));
    } catch (e) {
      /* 模块用了 ESM 语法或依赖了浏览器 API，跳过 */
    }
  }
  return map;
})();

/**
 * 解析页面 data: 块。
 * 把页面 js 顶部所有 `const x = require("...")` 声明抓出来，
 * 真实地 require 对应模块，再作为 `new Function` 的参数传进去。
 */
function pageData(pageDir) {
  const jsPath = path.join(MP, "pages", pageDir, pageDir + ".js");
  if (!fs.existsSync(jsPath)) return {};
  const src = fs.readFileSync(jsPath, "utf8");
  const m = src.match(/\n\s*data:\s*\{/);
  if (!m) return {};
  const start = src.indexOf("{", m.index);
  let depth = 0;
  let end = start;
  for (let i = start; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}") {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  const body = src.slice(start, end);

  /* --- 抓页面 js 里的 require 声明 --- */
  const names = [];
  const values = [];
  const re =
    /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*require\(\s*["']([^"']+)["']\s*\)/g;
  const reDestructure =
    /(?:const|let|var)\s*\{([^}]+)\}\s*=\s*require\(\s*["']([^"']+)["']\s*\)/g;
  let mm;

  /** 解析模块：相对路径优先，其次 utils 目录同名模块 */
  const loadModule = (rel, baseDir) => {
    if (rel.startsWith(".")) {
      const abs = path.resolve(baseDir, rel);
      /* 小程序的 require 不带 .js 后缀，这里两种都试 */
      const cands = [abs, abs + ".js", path.join(abs, "index.js")];
      for (const c of cands) {
        if (!fs.existsSync(c)) continue;
        try {
          return require(c);
        } catch (e) {
          /* 该文件可能是 ESM 或依赖浏览器 API，换下一个候选 */
        }
      }
      return null;
    }
    return UTIL_MODULES[rel.replace(/^.*\//, "")] ?? null;
  };

  while ((mm = re.exec(src)) !== null) {
    const [, name, rel] = mm;
    if (names.includes(name)) continue;
    let mod = loadModule(rel, path.dirname(jsPath));
    if (mod === null) {
      /* 组件 / 平台内置模块，给一个空对象占位，避免求值抛错 */
      mod = {};
    }
    names.push(name);
    values.push(mod);
  }

  /* 解构式：const { CREDIT_BASE_SCORE } = require("../../utils/config") */
  while ((mm = reDestructure.exec(src)) !== null) {
    const [, keys, rel] = mm;
    let mod = loadModule(rel, path.dirname(jsPath));
    if (mod === null) mod = {};
    for (const rawKey of keys.split(",")) {
      const key = rawKey.trim();
      if (!key) continue;
      const parts = key.split(":").map((s) => s.trim());
      const srcName = parts[0];
      const dstName = parts[1] || parts[0];
      if (names.includes(dstName)) continue;
      names.push(dstName);
      values.push(mod[srcName]);
    }
  }

  /* 页面里直接用到的常用全局常量 */
  const extraNames = ["LOCATIONS", "ZONE_DATA", "MAP_W", "MAP_H", "zoneColor", "buildingColor"];
  const extraValues = [
    (UTIL_MODULES["map-locations"] || {}).LOCATIONS || [],
    (UTIL_MODULES["map-zones"] || {}).ZONE_DATA || [],
    1000,
    700,
    () => ({ wash: "#eee", edge: "#ccc", dot: "#999", text: "#333" }),
    () => ({ fill: "#eee", stroke: "#ccc", text: "#333" }),
  ];
  for (const n of extraNames) {
    if (!names.includes(n)) {
      names.push(n);
      values.push(extraValues[extraNames.indexOf(n)]);
    }
  }

  try {
    const fn = new Function(...names, "return " + body + ";");
    return fn(...values) || {};
  } catch (e) {
    console.warn(`  ! ${pageDir}.js 的 data: 求值失败 —— ${e.message}`);
    return {};
  }
}

/* ---------------- 组装 ---------------- */

function collectWxss(pageDir) {
  const parts = [];
  const appWxss = path.join(MP, "app.wxss");
  if (fs.existsSync(appWxss)) parts.push(fs.readFileSync(appWxss, "utf8"));
  const pageWxss = path.join(MP, "pages", pageDir, pageDir + ".wxss");
  if (fs.existsSync(pageWxss)) parts.push(fs.readFileSync(pageWxss, "utf8"));
  return parts.join("\n");
}

function buildPage(pageDir) {
  const wxml = fs.readFileSync(path.join(MP, "pages", pageDir, pageDir + ".wxml"), "utf8");
  const data = Object.assign(
    {
      statusBarHeight: 47,
      navContentHeight: 40,
      navTotalHeight: 87,
      capsuleWidth: 87,
      capsuleRight: 7,
      menuRight: 94,
      unread: 3,
    },
    pageData(pageDir),
  );

  const out = [];
  renderLevel(tokenize(wxml), 0, data, out);

  const wxss = collectWxss(pageDir);
  const css = wxss
    .replace(/(^|\})\s*page\s*\{/g, "$1 .mp-page {")
    .replace(/@keyframes[^{]*\{[\s\S]*?\n\}/g, "");

  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${pageDir} · 小程序预览</title>
<style>
  :root { --m-red:#ae112a; --m-red-soft:#f9eaed; --m-page:#f6f6f6; --m-surface:#fff;
    --m-line:#eee; --m-line-2:#f0f0f0; --m-text:#1f2429; --m-text-2:#5a6169;
    --m-text-3:#9aa1a9; --m-danger:#c0392b; --m-danger-soft:#fdecea;
    --m-r-sm:8px; --m-r-md:10px; --m-r-lg:14px; --m-r-pill:999px;
    --m-status-h:47px; --m-bar-h:40px; --m-nav-total:87px; --m-safe-b:0px;
    --m-nav-h:56px; }
  * { box-sizing:border-box; -webkit-font-smoothing:antialiased; }
  body { margin:0; background:#e9ecef; font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif; }
  .mp-page { width:390px; min-height:844px; background:var(--m-page); margin:0 auto;
    position:relative; overflow:hidden; box-shadow:0 4px 24px rgba(0,0,0,.1); }
  .mp-status { height:var(--m-status-h); display:flex; align-items:center; justify-content:space-between;
    padding:0 18px 0 22px; font-size:12px; font-weight:600; color:#111; position:relative; z-index:60; }
  .mp-capsule { position:absolute; right:7px; top:51px; width:87px; height:32px; border-radius:16px;
    background:rgba(255,255,255,.72); border:.5px solid rgba(0,0,0,.12); display:flex; align-items:center;
    justify-content:space-around; font-size:15px; color:#111; z-index:60; }
  view, text, button, input, textarea, scroll-view, label { display:block; }
  text { display:inline; }
  button { font-family:inherit; }
  img { display:block; }
  /* 占位底色：图标缺失时能看出来，但不要撑大尺寸 */
  .mp-page img[src^="/images"] { background:#f0f1f3; }
</style>
<style>${css}</style>
</head><body>
<div class="mp-page">
  <div class="mp-status"><span>9:41</span><span>●●● ⌁ ▮</span></div>
  <div class="mp-capsule"><span>⋯</span><span>⊙</span></div>
  ${out.join("\n")}
</div>
</body></html>`;
}

/* ---------------- 主流程 ---------------- */

const appJson = JSON.parse(fs.readFileSync(path.join(MP, "app.json"), "utf8"));
const wanted = process.argv.slice(2);
const pages = (
  wanted.length ? wanted : appJson.pages.map((p) => p.split("/").pop())
).filter((p) => fs.existsSync(path.join(MP, "pages", p, p + ".wxml")));

fs.mkdirSync(OUT, { recursive: true });

/* 注意：首页目录叫 index，和预览目录的导航页 index.html 会撞名，
   所以首页的预览文件改名为 home.html。 */
const fileName = (p) => (p === "index" ? "home" : p);

pages.forEach((p) => {
  fs.writeFileSync(path.join(OUT, fileName(p) + ".html"), buildPage(p), "utf8");
  console.log("生成:", path.join("shots/mp-preview", fileName(p) + ".html"));
});

const links = pages
  .map((p) => `<li><a href="${fileName(p)}.html">${p}</a></li>`)
  .join("\n");
fs.writeFileSync(
  path.join(OUT, "_index.html"),
  `<!doctype html><meta charset="utf-8"><title>小程序页面预览</title>
<style>body{font-family:system-ui;padding:24px;background:#eef1f4}
h1{font-size:18px}ul{columns:3;list-style:none;padding:0}
li{margin:6px 0}a{display:block;padding:8px 12px;background:#fff;border-radius:8px;
text-decoration:none;color:#333;font-size:13px}</style>
<h1>小程序页面预览</h1><ul>${links}</ul>`,
  "utf8",
);
console.log("生成: shots/mp-preview/_index.html");
