/**
 * 小程序顶栏对齐检查
 * ------------------------------------------------------------
 * 统一的顶栏结构应该是：
 *   外层  padding-top: statusBarHeight   （只让开状态栏：时间 / 电量 / 信号）
 *   内层  height: navContentHeight       （导航条高度，与右上角胶囊按钮等高）
 *   标题  left:50% + translateX(-50%)     （绝对居中于屏幕中线）
 *
 * 之前的错误：
 *   1. 外层用 navTotalHeight（= 状态栏 + 导航条），内层又写导航条高度，
 *      等于多让位了一个导航条，标题整体下沉，没和胶囊按钮对齐；
 *   2. 内层为让开胶囊按钮设了不对称的 padding-right，
 *      绝对定位的标题用 left:50% 会跟着内容框整体偏右。
 *
 * 用法：node scripts/check-mp-nav.cjs
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../miniprogram");
const PAGES = path.join(ROOT, "pages");

const errs = [];
const warns = [];

function read(p) {
  try {
    return fs.readFileSync(p, "utf8");
  } catch (e) {
    return null;
  }
}

/* ---------- 1. 使用 .m-topbar 的页面 ---------- */
const dirs = fs.readdirSync(PAGES).filter((d) => fs.statSync(path.join(PAGES, d)).isDirectory());

dirs.forEach((d) => {
  const wxml = read(path.join(PAGES, d, d + ".wxml"));
  if (!wxml) return;

  /* 1.1 外层只能让开状态栏 */
  if (wxml.includes('class="m-topbar"')) {
    const m = wxml.match(/class="m-topbar"[^>]*style="([^"]*)"/);
    if (!m) {
      errs.push(`${d}: .m-topbar 缺少行内 padding-top`);
    } else if (!/padding-top:\s*\{\{\s*statusBarHeight\s*\}\}px/.test(m[1])) {
      errs.push(
        `${d}: .m-topbar 的 padding-top 应为 statusBarHeight（当前: ${m[1].trim()}）`,
      );
    } else if (/navTotalHeight/.test(m[1])) {
      errs.push(`${d}: .m-topbar 用了 navTotalHeight，标题会整体下沉一个导航条`);
    }
  }

  /* 1.2 内层导航条高度 */
  if (wxml.includes('class="m-topbar-in"')) {
    const m = wxml.match(/class="m-topbar-in"[^>]*style="([^"]*)"/);
    if (!m) {
      errs.push(`${d}: .m-topbar-in 缺少行内 height`);
    } else if (!/height:\s*\{\{\s*navContentHeight\s*\}\}px/.test(m[1])) {
      errs.push(`${d}: .m-topbar-in 的 height 应为 navContentHeight`);
    }
  }

  /* 1.3 标题必须包在全宽定位层里，才能落在屏幕中线 */
  const titles = wxml.match(/<view[^>]*class="m-topbar-title"[^>]*>/g) || [];
  if (titles.length) {
    if (!wxml.includes("m-topbar-title-layer")) {
      errs.push(`${d}: .m-topbar-title 必须包在 .m-topbar-title-layer 里，否则会偏右`);
    }
    titles.forEach((t) => {
      if (/margin-left:\s*\{\{\s*\(capsuleWidth/.test(t)) {
        errs.push(`${d}: .m-topbar-title 不该再用 margin-left 补偿（改用定位层）`);
      }
    });
  }

  /* 1.4 定位层必须提供让位胶囊的变量 */
  const layers = wxml.match(/<view[^>]*class="m-topbar-title-layer"[^>]*>/g) || [];
  layers.forEach((l) => {
    if (!/--m-topbar-pad-right/.test(l)) {
      errs.push(`${d}: .m-topbar-title-layer 缺少 --m-topbar-pad-right 变量`);
    }
  });
});

/* ---------- 2. 自定义红头（首页 / 订单 / 我的） ---------- */
const CUSTOM = {
  index: { nav: "home-nav", title: "home-nav-title" },
  orders: { nav: "ord-nav", title: "ord-nav-title" },
  mine: { nav: "mine-nav", title: "mine-nav-title" },
};

Object.keys(CUSTOM).forEach((d) => {
  const wxml = read(path.join(PAGES, d, d + ".wxml"));
  const wxss = read(path.join(PAGES, d, d + ".wxss"));
  if (!wxml || !wxss) return;

  const cfg = CUSTOM[d];

  /* 2.1 标题所在行必须有确定高度 */
  if (!new RegExp(`class="${cfg.nav}"[^>]*style="[^"]*height:\\s*\\{\\{\\s*navContentHeight\\s*\\}\\}px`).test(wxml)) {
    errs.push(`${d}: .${cfg.nav} 需要 height: navContentHeight（保证标题垂直居中位置固定）`);
  }

  /* 2.2 标题必须绝对居中 */
  const titleRe = new RegExp(`\\.${cfg.title}\\s*\\{([^}]*)\\}`);
  const m = wxss.match(titleRe);
  if (!m) {
    errs.push(`${d}: 找不到 .${cfg.title} 样式`);
  } else {
    const body = m[1];
    if (!/position:\s*absolute/.test(body)) errs.push(`${d}: .${cfg.title} 应为 absolute 定位`);
    if (!/left:\s*50%/.test(body)) errs.push(`${d}: .${cfg.title} 应用 left: 50% 居中`);
    if (!/translateX\(-50%\)/.test(body))
      errs.push(`${d}: .${cfg.title} 应用 translateX(-50%) 才能真正居中`);
  }
});

/* ---------- 3. 页面数据是否齐全 ---------- */
const NEED = ["statusBarHeight", "navContentHeight", "capsuleWidth", "capsuleRight"];
Object.keys(CUSTOM)
  .concat([
    "appeal", "contact", "credit", "login", "messages", "order-detail",
    "profile", "publish", "rules", "service", "settings", "wallet",
  ])
  .forEach((d) => {
    const js = read(path.join(PAGES, d, d + ".js"));
    if (!js) return;
    NEED.forEach((k) => {
      if (!new RegExp(k).test(js)) {
        errs.push(`${d}: 页面 data 里缺少 ${k}`);
      }
    });
  });

/* ---------- 输出 ---------- */
if (warns.length) {
  console.log("提醒：");
  warns.forEach((w) => console.log("  · " + w));
}

if (errs.length) {
  console.log("顶栏对齐检查未通过：");
  errs.forEach((e) => console.log("  ✗ " + e));
  console.log(`\n共 ${errs.length} 处问题`);
  process.exit(1);
}

console.log("✓ 顶栏对齐检查通过（标题均位于屏幕中线，与胶囊按钮同高）");
